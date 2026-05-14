import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { ImportWizard } from "./import-wizard";

export default async function ImportPage() {
  const membership = await getCurrentMembership();
  if (!membership || membership.role !== "admin") {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-muted-foreground text-sm">Only admins can import data.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: rawMembers } = await supabase.rpc("list_org_members", {
    p_org_id: membership.org.id,
  });
  const members = (
    (rawMembers ?? []) as Array<{
      user_id: string;
      email: string;
      display_name: string | null;
    }>
  ).map((m) => ({
    userId: m.user_id,
    email: m.email,
    displayName: m.display_name,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Import data</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Bulk-load deals and contacts from a spreadsheet — typically a Sevanta Dealflow export.
          Supported formats: .xlsx, .xls, .csv. Duplicates are detected by deal name (deals) or
          email (contacts) and skipped.
        </p>
      </header>

      <ImportWizard members={members} />
    </div>
  );
}
