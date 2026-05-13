"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * Send a magic link to the supplied email address. New users are created on
 * the fly — there is no separate sign-up endpoint for the magic-link flow.
 */
export async function signInWithMagicLink(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string | null)?.trim();
  if (!email) {
    return { ok: false, error: "Email is required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
      shouldCreateUser: true,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

/**
 * Sign in an existing user with email + password. Magic link is the default
 * but plenty of users prefer passwords for muscle memory.
 */
export async function signInWithPassword(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string | null)?.trim();
  const password = formData.get("password") as string | null;

  if (!email || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

/**
 * Sign up a new user with email + password. The first user creates an org
 * during onboarding; admins use the invite flow to add subsequent users.
 *
 * If the Supabase project requires email confirmation, the response is "ok"
 * but the user isn't signed in until they click the confirmation link. The
 * client should show a "check your email" state in that case.
 */
export async function signUpWithPassword(
  formData: FormData,
): Promise<ActionResult<{ requiresConfirmation: boolean }>> {
  const email = (formData.get("email") as string | null)?.trim();
  const password = formData.get("password") as string | null;
  const displayName = (formData.get("display_name") as string | null)?.trim() || null;

  if (!email || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: displayName ? { display_name: displayName } : undefined,
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // If session is null, Supabase requires email confirmation.
  return { ok: true, data: { requiresConfirmation: !data.session } };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

/**
 * Start a Google OAuth sign-in. Returns the authorize URL — the caller does
 * the redirect from the client so we keep the action stateless. Requires the
 * Google provider enabled in the Supabase project's auth settings.
 */
export async function signInWithGoogle(): Promise<ActionResult<{ url: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${getSiteUrl()}/auth/callback`,
    },
  });
  if (error || !data?.url) {
    return { ok: false, error: error?.message ?? "Could not start Google sign-in." };
  }
  return { ok: true, data: { url: data.url } };
}

export async function requestPasswordReset(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string | null)?.trim();
  if (!email) return { ok: false, error: "Email is required." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/reset-password`,
  });
  // Always return ok — don't leak whether the email exists.
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resetPassword(formData: FormData): Promise<ActionResult> {
  const password = formData.get("password") as string | null;
  if (!password || password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
