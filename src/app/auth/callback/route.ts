import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Auth callback. Handles the magic-link / email-confirmation code exchange
 * and, if an invite token is present, redeems it before redirecting.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const invite = url.searchParams.get("invite");
  const next = url.searchParams.get("next") ?? "/dashboard";

  if (!code) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_failed", url.origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_failed", url.origin));
  }

  // If this callback was triggered by an invitation email, redeem the token
  // server-side before deciding where to send the user.
  if (invite) {
    const { error: rpcError } = await supabase.rpc("accept_invite", { p_token: invite });
    if (rpcError) {
      // Token invalid / expired / wrong email — drop the user on the dashboard
      // anyway. The (app) layout will redirect to /onboarding if they have no
      // org, which is the right state for a "logged in, no org" user.
      return NextResponse.redirect(
        new URL("/dashboard?invite_error=" + encodeURIComponent(rpcError.message), url.origin),
      );
    }
    return NextResponse.redirect(new URL("/dashboard", url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
