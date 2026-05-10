import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { AiSettingsForm } from "./ai-form";

export default async function AiSettingsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  if (membership.role !== "admin") {
    redirect("/settings/profile");
  }

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("org_settings")
    .select("anthropic_api_key_encrypted, ai_auto_assess, ai_auto_tag, ai_auto_enrich")
    .eq("org_id", membership.org.id)
    .maybeSingle();

  return (
    <AiSettingsForm
      orgId={membership.org.id}
      hasKey={Boolean(settings?.anthropic_api_key_encrypted)}
      aiAutoAssess={settings?.ai_auto_assess ?? true}
      aiAutoTag={settings?.ai_auto_tag ?? false}
      aiAutoEnrich={settings?.ai_auto_enrich ?? false}
    />
  );
}
