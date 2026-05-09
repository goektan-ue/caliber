import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { WelcomeForm } from "./welcome-form";

/**
 * Post-invitation landing page. The invitee clicks the email link, the auth
 * callback redeems the invite token, then bounces them here to set a password
 * and confirm their display name. After that, they hit the regular dashboard.
 */
export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const membership = await getCurrentMembership();

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <WelcomeForm
        email={user.email ?? ""}
        orgName={membership?.org.name ?? null}
        currentDisplayName={
          membership?.displayName ??
          (user.user_metadata?.display_name as string | undefined) ??
          null
        }
      />
    </div>
  );
}
