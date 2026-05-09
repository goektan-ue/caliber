import { Mail } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { OrganizationForm } from "./organization-form";

export default async function OrganizationPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();
  const { data: address } = await supabase
    .from("inbound_addresses")
    .select("address")
    .eq("org_id", membership.org.id)
    .eq("is_active", true)
    .maybeSingle();

  return (
    <div className="space-y-12">
      <OrganizationForm
        orgId={membership.org.id}
        name={membership.org.name}
        description={membership.org.description}
        thesis={membership.org.thesis}
        canEdit={membership.role === "admin"}
      />

      {address?.address && (
        <section className="bg-card space-y-3 rounded-lg border p-5">
          <div className="flex items-center gap-2">
            <Mail className="size-4" />
            <h3 className="text-sm font-semibold">Your inbound deal address</h3>
          </div>
          <p className="text-muted-foreground text-sm">
            Forward (or CC) any pitch email to this address — Caliber creates a deal with the email,
            attachments, and a two-paragraph AI assessment.
          </p>
          <code className="bg-muted block rounded-md p-3 font-mono text-sm break-all">
            {address.address}
          </code>
        </section>
      )}
    </div>
  );
}
