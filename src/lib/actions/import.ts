"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";
import { parseSpreadsheet } from "@/lib/import/parse";
import {
  guessContactMapping,
  guessDealMapping,
  normalisePriority,
  normaliseStage,
  parseDealSize,
  type ContactField,
  type DealField,
} from "@/lib/import/mappings";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export interface PreviewResult {
  headers: string[];
  previewRows: Array<Record<string, string>>;
  totalRows: number;
  guess: Record<string, string>;
  uniqueStages: string[];
  uniqueOwners: string[];
}

export async function previewSpreadsheet(
  formData: FormData,
  kind: "deals" | "contacts",
): Promise<Result<PreviewResult>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };
  if (membership.role !== "admin") return { ok: false, error: "Admins only." };

  const file = formData.get("file") as File | null;
  if (!file) return { ok: false, error: "No file uploaded." };

  const buffer = await file.arrayBuffer();
  const parsed = parseSpreadsheet(buffer);
  if (parsed.totalRows === 0) {
    return { ok: false, error: "Spreadsheet is empty or unreadable." };
  }

  const guess =
    kind === "deals" ? guessDealMapping(parsed.headers) : guessContactMapping(parsed.headers);

  // Collect distinct values for the columns that need a value-mapping step.
  const uniqueStages = new Set<string>();
  const uniqueOwners = new Set<string>();
  if (kind === "deals") {
    const stageCol = (guess as Partial<Record<DealField, string>>).stage;
    const ownerCol = (guess as Partial<Record<DealField, string>>).owner_email;
    for (const row of parsed.rows) {
      if (stageCol) {
        const v = row[stageCol];
        if (v) uniqueStages.add(v);
      }
      if (ownerCol) {
        const v = row[ownerCol];
        if (v) uniqueOwners.add(v);
      }
    }
  }

  return {
    ok: true,
    data: {
      headers: parsed.headers,
      previewRows: parsed.rows.slice(0, 5),
      totalRows: parsed.totalRows,
      guess: guess as Record<string, string>,
      uniqueStages: Array.from(uniqueStages).slice(0, 30),
      uniqueOwners: Array.from(uniqueOwners).slice(0, 30),
    },
  };
}

export interface ImportSummary {
  inserted: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
}

interface ImportPayload {
  fieldMap: Record<string, string>;
  stageMap: Record<string, string>;
  ownerMap: Record<string, string>; // raw owner value → user_id
  rows: Array<Record<string, string>>;
}

export async function importDeals(payload: ImportPayload): Promise<Result<ImportSummary>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };
  if (membership.role !== "admin") return { ok: false, error: "Admins only." };

  const fm = payload.fieldMap as Partial<Record<DealField, string>>;
  if (!fm.name) return { ok: false, error: "Map the deal name column before importing." };

  const supabase = createAdminClient();
  const errors: ImportSummary["errors"] = [];
  let inserted = 0;
  let skipped = 0;

  // Fetch existing deal names so we can dedupe.
  const { data: existing } = await supabase
    .from("deals")
    .select("name")
    .eq("org_id", membership.org.id)
    .is("deleted_at", null);
  const existingNames = new Set(
    ((existing ?? []) as Array<{ name: string }>).map((d) => d.name.toLowerCase()),
  );

  // Insert in batches of 50 — keeps Postgres happy and lets us pick up batch
  // errors without losing the whole import.
  const batchSize = 50;
  for (let i = 0; i < payload.rows.length; i += batchSize) {
    const slice = payload.rows.slice(i, i + batchSize);
    const inserts: Array<Record<string, unknown>> = [];

    for (let j = 0; j < slice.length; j++) {
      const row = slice[j];
      const rowIdx = i + j + 2; // 1-based, plus header row
      const name = (row[fm.name!] ?? "").trim();
      if (!name) {
        errors.push({ row: rowIdx, reason: "Missing deal name" });
        continue;
      }
      if (existingNames.has(name.toLowerCase())) {
        skipped += 1;
        continue;
      }
      existingNames.add(name.toLowerCase());

      const rawStage = fm.stage ? row[fm.stage] : "";
      const mappedStageKey = (payload.stageMap[rawStage] ?? "").trim();
      let stage = mappedStageKey || normaliseStage(rawStage) || "lead";

      // Sevanta-specific: a "Status" column with value Inactive marks the deal
      // as dead regardless of the Stage letter. Force it to passed so it lands
      // in the right pile.
      const statusVal = row["Status"]?.toLowerCase().trim();
      if (statusVal === "inactive") stage = "passed";

      const rawOwner = fm.owner_email ? row[fm.owner_email] : "";
      const ownerId = payload.ownerMap[rawOwner] || null;

      const rawSize = fm.deal_size_usd ? row[fm.deal_size_usd] : "";
      const dealSize = rawSize ? parseDealSize(rawSize) : null;

      const rawPriority = fm.priority ? row[fm.priority] : "";
      const priority = rawPriority ? normalisePriority(rawPriority) : null;

      inserts.push({
        org_id: membership.org.id,
        name,
        description: fm.description ? row[fm.description] || null : null,
        stage,
        status: "active",
        owner_id: ownerId,
        country: fm.country ? row[fm.country] || null : null,
        website: fm.website ? row[fm.website] || null : null,
        sector: fm.sector ? row[fm.sector] || null : null,
        round: fm.round ? row[fm.round] || null : null,
        deal_size_usd: dealSize,
        priority,
        source_type: fm.source_type ? row[fm.source_type] || null : null,
        source_notes: fm.source_notes ? row[fm.source_notes] || null : null,
      });
    }

    if (inserts.length === 0) continue;
    const { error, count } = await supabase.from("deals").insert(inserts, { count: "exact" });

    if (error) {
      errors.push({ row: i + 2, reason: `Batch insert failed: ${error.message}` });
    } else {
      inserted += count ?? inserts.length;
    }
  }

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "deal",
    entityId: null,
    changes: { source: "import", inserted, skipped, errors: errors.length, bulk: true },
  });

  revalidatePath("/deals");
  return { ok: true, data: { inserted, skipped, errors } };
}

export async function importContacts(payload: ImportPayload): Promise<Result<ImportSummary>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };
  if (membership.role !== "admin") return { ok: false, error: "Admins only." };

  const fm = payload.fieldMap as Partial<Record<ContactField, string>>;
  if (!fm.name) return { ok: false, error: "Map the contact name column before importing." };

  const supabase = createAdminClient();
  const errors: ImportSummary["errors"] = [];
  let inserted = 0;
  let skipped = 0;

  // Dedupe by lowercase email; contacts without email fall through.
  const { data: existing } = await supabase
    .from("contacts")
    .select("email")
    .eq("org_id", membership.org.id);
  const existingEmails = new Set(
    ((existing ?? []) as Array<{ email: string | null }>)
      .map((c) => c.email?.toLowerCase())
      .filter((e): e is string => Boolean(e)),
  );

  const batchSize = 100;
  for (let i = 0; i < payload.rows.length; i += batchSize) {
    const slice = payload.rows.slice(i, i + batchSize);
    const inserts: Array<Record<string, unknown>> = [];

    for (let j = 0; j < slice.length; j++) {
      const row = slice[j];
      const rowIdx = i + j + 2;
      const name = (row[fm.name!] ?? "").trim();
      if (!name) {
        errors.push({ row: rowIdx, reason: "Missing contact name" });
        continue;
      }
      const email = fm.email ? row[fm.email]?.trim().toLowerCase() || null : null;
      if (email && existingEmails.has(email)) {
        skipped += 1;
        continue;
      }
      if (email) existingEmails.add(email);

      inserts.push({
        org_id: membership.org.id,
        deal_id: null,
        name,
        email,
        title: fm.title ? row[fm.title] || null : null,
        linkedin_url: fm.linkedin_url ? row[fm.linkedin_url] || null : null,
        role: fm.role ? row[fm.role]?.toLowerCase() || null : null,
      });
    }

    if (inserts.length === 0) continue;
    const { error, count } = await supabase.from("contacts").insert(inserts, { count: "exact" });
    if (error) {
      errors.push({ row: i + 2, reason: `Batch insert failed: ${error.message}` });
    } else {
      inserted += count ?? inserts.length;
    }
  }

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "contact",
    entityId: null,
    changes: { source: "import", inserted, skipped, errors: errors.length, bulk: true },
  });

  revalidatePath("/contacts");
  return { ok: true, data: { inserted, skipped, errors } };
}
