"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit/log";

type Result = { ok: true } | { ok: false; error: string };

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * Create a pending invite and send a magic-link email to the invitee.
 *
 * The OTP redirect carries the invite token, so /auth/callback can call
 * accept_invite() after exchanging the code for a session.
 */
export async function createInvite(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const email = (formData.get("email") as string | null)?.trim().toLowerCase();
  const role = (formData.get("role") as string | null) || "member";

  if (!orgId || !email) {
    return { ok: false, error: "Org and email are required." };
  }
  if (role !== "admin" && role !== "member") {
    return { ok: false, error: "Role must be admin or member." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  // Insert pending_invite (RLS gates this to admins).
  const { data: invite, error } = await supabase
    .from("pending_invites")
    .upsert(
      {
        org_id: orgId,
        email,
        role,
        created_by: user.id,
        accepted_at: null,
        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      },
      { onConflict: "org_id,email" },
    )
    .select("token")
    .single();

  if (error || !invite) {
    return { ok: false, error: error?.message ?? "Could not create invite." };
  }

  // Send magic link to the invitee. Redirect carries the token through.
  const redirectTo = `${getSiteUrl()}/auth/callback?invite=${invite.token}`;
  const { error: otpError } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
  });

  if (otpError) {
    return { ok: false, error: otpError.message };
  }

  await logAudit({
    orgId,
    action: "invited",
    entityType: "invite",
    entityId: null,
    changes: { email, role },
  });

  revalidatePath("/settings/members");
  return { ok: true };
}

export async function revokeInvite(formData: FormData): Promise<Result> {
  const inviteId = formData.get("invite_id") as string | null;
  if (!inviteId) {
    return { ok: false, error: "Missing invite id." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("pending_invites")
    .select("org_id, email")
    .eq("id", inviteId)
    .maybeSingle();

  const { error } = await supabase.from("pending_invites").delete().eq("id", inviteId);

  if (error) {
    return { ok: false, error: error.message };
  }

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "deleted",
      entityType: "invite",
      entityId: inviteId,
      changes: { email: existing.email },
    });
  }

  revalidatePath("/settings/members");
  return { ok: true };
}

export async function removeMember(formData: FormData): Promise<Result> {
  const memberId = formData.get("member_id") as string | null;
  if (!memberId) {
    return { ok: false, error: "Missing member id." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("org_members")
    .select("org_id, user_id, role")
    .eq("id", memberId)
    .maybeSingle();

  const { error } = await supabase.from("org_members").delete().eq("id", memberId);

  if (error) {
    return { ok: false, error: error.message };
  }

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "left",
      entityType: "member",
      entityId: memberId,
      changes: { user_id: existing.user_id, role: existing.role },
    });
  }

  revalidatePath("/settings/members");
  return { ok: true };
}

/**
 * Server-side acceptance of an invite token. Called from /auth/callback after
 * the user has authenticated.
 */
export async function acceptInvite(token: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * GDPR Art. 17 — anonymise a user's authored content and remove them from the
 * org. Only admins can call this. The audit log entry of the removal is
 * retained as a forensic record without PII.
 */
export async function forgetUser(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const userId = formData.get("user_id") as string | null;
  if (!orgId || !userId) return { ok: false, error: "Missing org or user id." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("forget_user", { p_org_id: orgId, p_user_id: userId });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/members");
  return { ok: true };
}
