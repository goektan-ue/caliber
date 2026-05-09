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
  // server-side and route the user through /welcome to set a password before
  // they can sign in normally next time.
  if (invite) {
    const { error: rpcError } = await supabase.rpc("accept_invite", { p_token: invite });
    if (rpcError) {
      return NextResponse.redirect(
        new URL("/dashboard?invite_error=" + encodeURIComponent(rpcError.message), url.origin),
      );
    }
    return NextResponse.redirect(new URL("/welcome", url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
