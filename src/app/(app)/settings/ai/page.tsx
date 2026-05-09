import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { AiSettingsForm } from "./ai-form";

export default async function AiSettingsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  // Members shouldn't see this tab at all (filtered in layout), but server-side
  // gate the page in case someone hits the URL directly.
  if (membership.role !== "admin") {
    redirect("/settings/profile");
  }

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("org_settings")
    .select("anthropic_api_key_encrypted")
    .eq("org_id", membership.org.id)
    .maybeSingle();

  return (
    <AiSettingsForm
      orgId={membership.org.id}
      hasKey={Boolean(settings?.anthropic_api_key_encrypted)}
    />
  );
}
