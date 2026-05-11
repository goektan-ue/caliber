"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit/log";

type Result = { ok: true } | { ok: false; error: string };

export async function createComment(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const body = (formData.get("body") as string | null)?.trim();

  if (!dealId || !body) return { ok: false, error: "Comment can't be empty." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  // Need org_id for audit; read from deal.
  const { data: deal } = await supabase
    .from("deals")
    .select("org_id")
    .eq("id", dealId)
    .maybeSingle();

  const { data: inserted, error } = await supabase
    .from("comments")
    .insert({
      deal_id: dealId,
      author_type: "user",
      author_id: user.id,
      body_md: body,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  // Bump deal's last_activity_at
  await supabase
    .from("deals")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  if (deal && inserted) {
    await logAudit({
      orgId: deal.org_id as string,
      action: "commented",
      entityType: "deal",
      entityId: dealId,
      changes: { comment_id: inserted.id, preview: body.slice(0, 140) },
    });
  }

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function deleteComment(formData: FormData): Promise<Result> {
  const commentId = formData.get("comment_id") as string | null;
  const dealId = formData.get("deal_id") as string | null;
  if (!commentId || !dealId) return { ok: false, error: "Missing comment or deal id." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  // Only the author can delete their own comments — RLS enforces this too,
  // but we short-circuit here for a nicer error.
  const { data: existing } = await supabase
    .from("comments")
    .select("author_id, deal_id, deals!inner(org_id)")
    .eq("id", commentId)
    .maybeSingle();

  if (!existing) return { ok: false, error: "Comment not found." };
  if (existing.author_id !== user.id) {
    return { ok: false, error: "Only the author can delete this comment." };
  }

  const { error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", commentId);

  if (error) return { ok: false, error: error.message };

  // Supabase's joined select returns the relation as an array even for
  // single-row joins; normalise to the first row.
  const joined = existing as unknown as { deals: { org_id: string } | { org_id: string }[] };
  const orgId = Array.isArray(joined.deals) ? joined.deals[0]?.org_id : joined.deals?.org_id;
  if (orgId) {
    await logAudit({
      orgId,
      action: "deleted",
      entityType: "comment",
      entityId: commentId,
      changes: { deal_id: dealId },
    });
  }

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}
