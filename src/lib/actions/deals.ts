"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";
import { STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import {
  NDA_STATUS_VALUES,
  PRIORITY_VALUES,
  SOURCE_TYPE_VALUES,
  type NdaStatus,
  type Priority,
  type SourceType,
} from "@/lib/constants/deal-fields";
import { runMemoGeneration } from "@/lib/ai/memo";
import { enrichFromWebsite } from "@/lib/ai/enrich";
import { persistThesisFit, scoreDealAgainstThesis } from "@/lib/ai/thesis-fit";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

function parsePriority(raw: string | null): Priority | null {
  if (!raw) return null;
  return PRIORITY_VALUES.includes(raw as Priority) ? (raw as Priority) : null;
}
function parseSourceType(raw: string | null): SourceType | null {
  if (!raw) return null;
  return SOURCE_TYPE_VALUES.includes(raw as SourceType) ? (raw as SourceType) : null;
}
function parseNda(raw: string | null): NdaStatus | null {
  if (!raw) return null;
  return NDA_STATUS_VALUES.includes(raw as NdaStatus) ? (raw as NdaStatus) : null;
}

export async function createDeal(formData: FormData): Promise<Result<{ dealId: string }>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const name = (formData.get("name") as string | null)?.trim();
  if (!name) return { ok: false, error: "Name is required." };

  const description = (formData.get("description") as string | null)?.trim() || null;
  const website = (formData.get("website") as string | null)?.trim() || null;
  const country = (formData.get("country") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .insert({
      org_id: membership.org.id,
      name,
      description,
      website,
      country,
      stage: "lead",
      status: "active",
      owner_id: membership.user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "Could not create deal." };

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "deal",
    entityId: data.id,
    changes: { name },
  });

  // Fire-and-forget: score the new deal against the firm's thesis.
  void scoreDealAgainstThesis(membership.org.id, data.id)
    .then((result) => (result ? persistThesisFit(data.id, result) : null))
    .catch((err) => console.error("[thesis-fit] background scoring failed:", err));

  revalidatePath("/deals");
  return { ok: true, data: { dealId: data.id } };
}

export async function rescoreThesisFit(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const result = await scoreDealAgainstThesis(membership.org.id, dealId);
  if (!result) {
    return {
      ok: false,
      error: "Could not score — set a firm thesis in Organization settings and an Anthropic key.",
    };
  }
  await persistThesisFit(dealId, result);
  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function updateDealStage(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const stage = formData.get("stage") as string | null;

  if (!dealId || !stage) return { ok: false, error: "Missing deal or stage." };
  if (!STAGE_VALUES.includes(stage as Stage)) {
    return { ok: false, error: "Invalid stage." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Read existing stage so we can record the transition.
  const { data: existing } = await supabase
    .from("deals")
    .select("stage")
    .eq("id", dealId)
    .maybeSingle();
  const fromStage = existing?.stage as string | null;

  const { error } = await supabase
    .from("deals")
    .update({ stage, last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  if (error) return { ok: false, error: error.message };

  if (fromStage && fromStage !== stage && user) {
    await supabase.from("deal_history").insert({
      deal_id: dealId,
      actor_id: user.id,
      event_type: "stage_change",
      from_value: fromStage,
      to_value: stage,
    });
  }

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function updateDealDetails(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const name = (formData.get("name") as string | null)?.trim();
  if (!dealId || !name) return { ok: false, error: "Deal id and name are required." };

  const description = (formData.get("description") as string | null)?.trim() || null;
  const website = (formData.get("website") as string | null)?.trim() || null;
  const country = (formData.get("country") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ name, description, website, country })
    .eq("id", dealId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function setDealOwner(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const ownerId = (formData.get("owner_id") as string | null) || null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();
  const { error } = await supabase.from("deals").update({ owner_id: ownerId }).eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function updateDealPriority(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const priority = parsePriority(formData.get("priority") as string | null);
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();
  const { error } = await supabase.from("deals").update({ priority }).eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function updateDealSupportingInfo(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const sector = (formData.get("sector") as string | null)?.trim() || null;
  const round = (formData.get("round") as string | null)?.trim() || null;
  const dealSizeRaw = formData.get("deal_size_usd") as string | null;
  const dealSize = dealSizeRaw && dealSizeRaw.trim() ? Number(dealSizeRaw) : null;
  const ndaStatus = parseNda(formData.get("nda_status") as string | null);

  if (dealSize !== null && (Number.isNaN(dealSize) || dealSize < 0)) {
    return { ok: false, error: "Deal size must be a non-negative number." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ sector, round, deal_size_usd: dealSize, nda_status: ndaStatus })
    .eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function updateDealSource(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const sourceType = parseSourceType(formData.get("source_type") as string | null);
  const sourceNotes = (formData.get("source_notes") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ source_type: sourceType, source_notes: sourceNotes })
    .eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function generateMemo(formData: FormData): Promise<Result<{ memo: string }>> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const result = await runMemoGeneration({ orgId: membership.org.id, dealId });
  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath(`/deals/${dealId}`);
  return { ok: true, data: { memo: result.memo } };
}

export async function enrichDealFromWebsite(formData: FormData): Promise<
  | {
      ok: true;
      data: {
        description: string | null;
        sector: string | null;
        country: string | null;
        suggestedTags: string[];
      };
    }
  | { ok: false; error: string }
> {
  const url = (formData.get("website") as string | null)?.trim();
  if (!url) return { ok: false, error: "Website URL is required." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const result = await enrichFromWebsite(membership.org.id, url);
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, data: result.data };
}

export async function bulkUpdateStage(formData: FormData): Promise<Result> {
  const dealIdsRaw = formData.get("deal_ids") as string | null;
  const stage = formData.get("stage") as string | null;

  if (!dealIdsRaw || !stage) return { ok: false, error: "Missing deals or stage." };
  if (!STAGE_VALUES.includes(stage as Stage)) return { ok: false, error: "Invalid stage." };

  const dealIds = dealIdsRaw.split(",").filter(Boolean);
  if (dealIds.length === 0) return { ok: false, error: "No deals selected." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ stage, last_activity_at: new Date().toISOString() })
    .in("id", dealIds);

  if (error) return { ok: false, error: error.message };

  await logAudit({
    orgId: membership.org.id,
    action: "stage_changed",
    entityType: "deal",
    entityId: null,
    changes: { stage, deal_ids: dealIds, count: dealIds.length, bulk: true },
  });

  revalidatePath("/deals");
  return { ok: true };
}

export async function bulkArchiveDeals(formData: FormData): Promise<Result> {
  const dealIdsRaw = formData.get("deal_ids") as string | null;
  if (!dealIdsRaw) return { ok: false, error: "No deals selected." };
  const dealIds = dealIdsRaw.split(",").filter(Boolean);
  if (dealIds.length === 0) return { ok: false, error: "No deals selected." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ deleted_at: new Date().toISOString() })
    .in("id", dealIds)
    .eq("org_id", membership.org.id);

  if (error) return { ok: false, error: error.message };

  await logAudit({
    orgId: membership.org.id,
    action: "deleted",
    entityType: "deal",
    entityId: null,
    changes: { deal_ids: dealIds, count: dealIds.length, bulk: true },
  });

  revalidatePath("/deals");
  return { ok: true };
}

export async function setDealFunds(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const fundIdsRaw = formData.get("fund_ids") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const fundIds = (fundIdsRaw ?? "").split(",").filter(Boolean);

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();

  // Replace all fund links for this deal — delete then insert.
  const { error: delErr } = await supabase.from("deal_funds").delete().eq("deal_id", dealId);
  if (delErr) return { ok: false, error: delErr.message };

  if (fundIds.length > 0) {
    const rows = fundIds.map((fid) => ({ deal_id: dealId, fund_id: fid }));
    const { error: insErr } = await supabase.from("deal_funds").insert(rows);
    if (insErr) return { ok: false, error: insErr.message };
  }

  await logAudit({
    orgId: membership.org.id,
    action: "updated",
    entityType: "deal",
    entityId: dealId,
    changes: { funds: fundIds },
  });

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function softDeleteDeal(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();

  // Read for audit context before the soft-delete.
  const { data: existing } = await supabase
    .from("deals")
    .select("org_id, name")
    .eq("id", dealId)
    .maybeSingle();

  const { error } = await supabase
    .from("deals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "deleted",
      entityType: "deal",
      entityId: dealId,
      changes: { name: existing.name },
    });
  }

  revalidatePath("/deals");
  return { ok: true };
}

export async function restoreDeal(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("deals")
    .select("org_id, name")
    .eq("id", dealId)
    .maybeSingle();

  const { error } = await supabase
    .from("deals")
    .update({ deleted_at: null, last_activity_at: new Date().toISOString() })
    .eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "restored",
      entityType: "deal",
      entityId: dealId,
      changes: { name: existing.name },
    });
  }

  revalidatePath("/deals");
  revalidatePath("/settings/recycle-bin");
  return { ok: true };
}
