import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { getCurrentMembership, getServerUser } from "@/lib/data/membership";

/**
 * Protected layout. Bounces unauthenticated users to /sign-in and authenticated
 * users without an org to /onboarding.
 *
 * Both helpers are React-cached, so layout + page calls share one round-trip
 * each. No need to await `auth.getUser()` directly here.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  if (!user) redirect("/sign-in");

  const membership = await getCurrentMembership();
  if (!membership) redirect("/onboarding");

  return <AppShell membership={membership}>{children}</AppShell>;
}
