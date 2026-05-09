import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

/**
 * Protected layout. Bounces unauthenticated users to /sign-in and authenticated
 * users without an org to /onboarding. Once both checks pass, every page
 * inside (app) renders inside the AppShell with the sidebar.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const membership = await getCurrentMembership();
  if (!membership) {
    redirect("/onboarding");
  }

  return <AppShell membership={membership}>{children}</AppShell>;
}
