"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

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

  const { error } = await supabase.from("comments").insert({
    deal_id: dealId,
    author_type: "user",
    author_id: user.id,
    body_md: body,
  });

  if (error) return { ok: false, error: error.message };

  // Bump deal's last_activity_at
  await supabase
    .from("deals")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}
