import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/**
 * Protected layout for the authenticated app. Middleware also checks auth, but
 * a server-side check here is the second line of defense and keeps the data
 * loaders below from ever running for an anonymous visitor.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  return <>{children}</>;
}
