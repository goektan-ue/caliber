"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

/**
 * Update the calling user's display name (auth metadata) and the matching
 * row in org_members. Both writes happen so dashboards and comments show the
 * right name everywhere.
 */
export async function updateProfile(formData: FormData): Promise<Result> {
  const memberId = formData.get("member_id") as string | null;
  const displayName = (formData.get("display_name") as string | null)?.trim() || null;

  if (!memberId) return { ok: false, error: "Missing member id." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  // 1. Update Supabase user metadata.
  const { error: userError } = await supabase.auth.updateUser({
    data: { display_name: displayName },
  });
  if (userError) return { ok: false, error: userError.message };

  // 2. Update org_members row for this user.
  const { error: memberError } = await supabase
    .from("org_members")
    .update({ display_name: displayName })
    .eq("id", memberId);
  if (memberError) return { ok: false, error: memberError.message };

  revalidatePath("/settings/profile");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updatePassword(formData: FormData): Promise<Result> {
  const password = formData.get("password") as string | null;
  if (!password || password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * GDPR Art. 20 — return everything the calling user has authored in this org
 * as a JSON blob. The page wraps it in a downloadable file.
 */
export async function exportMyData(): Promise<Result<{ json: string }>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("export_user_data", {
    p_org_id: membership.org.id,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: { json: JSON.stringify(data, null, 2) } };
}
