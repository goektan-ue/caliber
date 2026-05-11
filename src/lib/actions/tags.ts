"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Add a tag to a deal. Creates the tag if it doesn't already exist for the org.
 */
export async function addTagToDeal(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const rawName = (formData.get("name") as string | null)?.trim();

  if (!dealId || !rawName) return { ok: false, error: "Deal and tag name required." };
  const name = rawName.toLowerCase();

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();

  // Upsert the tag (keeps things atomic-ish; conflict is fine).
  const { data: tag, error: tagError } = await supabase
    .from("tags")
    .upsert({ org_id: membership.org.id, name }, { onConflict: "org_id,name" })
    .select("id")
    .single();

  if (tagError || !tag) return { ok: false, error: tagError?.message ?? "Tag failed." };

  const { error: linkError } = await supabase
    .from("deal_tags")
    .insert({ deal_id: dealId, tag_id: tag.id });

  // Ignore unique-violation: tag already linked.
  if (linkError && !linkError.message.includes("duplicate")) {
    return { ok: false, error: linkError.message };
  }

  await logAudit({
    orgId: membership.org.id,
    action: "tagged",
    entityType: "deal",
    entityId: dealId,
    changes: { tag: name },
  });

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function removeTagFromDeal(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const tagId = formData.get("tag_id") as string | null;
  if (!dealId || !tagId) return { ok: false, error: "Missing deal or tag." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("name").eq("id", tagId).maybeSingle();

  const { error } = await supabase
    .from("deal_tags")
    .delete()
    .eq("deal_id", dealId)
    .eq("tag_id", tagId);

  if (error) return { ok: false, error: error.message };

  await logAudit({
    orgId: membership.org.id,
    action: "untagged",
    entityType: "deal",
    entityId: dealId,
    changes: { tag: tag?.name ?? null },
  });

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}
