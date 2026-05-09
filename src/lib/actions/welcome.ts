"use server";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/**
 * One-shot setup after accepting an invitation:
 *   - Set the user's password (so they can sign in next time without an email link)
 *   - Save their display name on auth.users metadata and org_members
 */
export async function completeWelcome(formData: FormData): Promise<Result> {
  const password = formData.get("password") as string | null;
  const displayName = (formData.get("display_name") as string | null)?.trim() || null;

  if (!password || password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const { error: updateError } = await supabase.auth.updateUser({
    password,
    data: displayName ? { display_name: displayName } : undefined,
  });
  if (updateError) return { ok: false, error: updateError.message };

  if (displayName) {
    await supabase.from("org_members").update({ display_name: displayName }).eq("user_id", user.id);
  }

  return { ok: true };
}
