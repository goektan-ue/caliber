import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { CustomFieldsView } from "./custom-fields-view";

interface FieldDef {
  id: string;
  entity_type: string;
  field_name: string;
  field_type: string;
  field_options: unknown;
  position: number;
}

export default async function CustomFieldsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;
  if (membership.role !== "admin") redirect("/settings/profile");

  const supabase = await createClient();
  const { data: rawFields } = await supabase
    .from("custom_field_definitions")
    .select("id, entity_type, field_name, field_type, field_options, position")
    .eq("org_id", membership.org.id)
    .order("entity_type", { ascending: true })
    .order("position", { ascending: true });

  return <CustomFieldsView fields={(rawFields ?? []) as FieldDef[]} orgId={membership.org.id} />;
}
