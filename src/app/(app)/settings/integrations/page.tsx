import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { IntegrationsForm } from "./integrations-form";

export default async function IntegrationsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;
  if (membership.role !== "admin") redirect("/settings/profile");

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("org_settings")
    .select("slack_webhook_url")
    .eq("org_id", membership.org.id)
    .maybeSingle();

  const { data: address } = await supabase
    .from("inbound_addresses")
    .select("address")
    .eq("org_id", membership.org.id)
    .eq("is_active", true)
    .maybeSingle();

  return (
    <IntegrationsForm
      orgId={membership.org.id}
      slackWebhookUrl={settings?.slack_webhook_url ?? null}
      inboundAddress={address?.address ?? null}
    />
  );
}
