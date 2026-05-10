import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { FundsView } from "./funds-view";

interface FundRow {
  id: string;
  name: string;
  created_at: string;
}

export default async function FundsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();
  const { data: rawFunds } = await supabase
    .from("funds")
    .select("id, name, created_at")
    .eq("org_id", membership.org.id)
    .order("name", { ascending: true });

  return (
    <FundsView funds={(rawFunds ?? []) as FundRow[]} canManage={membership.role === "admin"} />
  );
}
