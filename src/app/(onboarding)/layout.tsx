import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/**
 * Onboarding requires auth but explicitly does NOT require an org — that's the
 * whole point. If the user already has an org, bounce them to the dashboard
 * instead of looping them through onboarding again.
 */
export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: memberships } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1);

  if (memberships && memberships.length > 0) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
