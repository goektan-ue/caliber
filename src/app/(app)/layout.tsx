import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/**
 * Protected layout for the authenticated app. The proxy also gates auth, but
 * the org-membership check has to happen here — middleware can't easily query
 * the database. Anyone signed in but without an org is bounced to onboarding.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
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

  if (!memberships || memberships.length === 0) {
    redirect("/onboarding");
  }

  return <>{children}</>;
}
