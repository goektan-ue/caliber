"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";

type Result = { ok: true } | { ok: false; error: string };

export async function createFund(formData: FormData): Promise<Result> {
  const name = (formData.get("name") as string | null)?.trim();
  if (!name) return { ok: false, error: "Fund name is required." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("funds")
    .insert({ org_id: membership.org.id, name })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not create fund." };

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "fund",
    entityId: data.id,
    changes: { name },
  });

  revalidatePath("/settings/funds");
  return { ok: true };
}

export async function deleteFund(formData: FormData): Promise<Result> {
  const fundId = formData.get("fund_id") as string | null;
  if (!fundId) return { ok: false, error: "Missing fund id." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("funds")
    .select("org_id, name")
    .eq("id", fundId)
    .maybeSingle();

  const { error } = await supabase.from("funds").delete().eq("id", fundId);
  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "deleted",
      entityType: "fund",
      entityId: fundId,
      changes: { name: existing.name },
    });
  }

  revalidatePath("/settings/funds");
  return { ok: true };
}
