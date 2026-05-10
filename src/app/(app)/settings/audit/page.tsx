import { redirect } from "next/navigation";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { relativeTime } from "@/lib/utils/date";

interface AuditRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  changes: Record<string, unknown> | null;
  created_at: string;
}

export default async function AuditLogPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;
  if (membership.role !== "admin") redirect("/settings/profile");

  const supabase = await createClient();
  const [{ data: rawLog }, { data: rawMembers }] = await Promise.all([
    supabase
      .from("audit_log")
      .select("id, actor_id, action, entity_type, entity_id, changes, created_at")
      .eq("org_id", membership.org.id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.rpc("list_org_members", { p_org_id: membership.org.id }),
  ]);

  const log = (rawLog ?? []) as AuditRow[];
  const userMap = new Map<string, string>();
  for (const m of (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>) {
    userMap.set(m.user_id, m.display_name ?? m.email);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Audit log</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Last 200 actions performed in your org. Useful for compliance, forensics, and the
          &ldquo;wait, who deleted that?&rdquo; question.
        </p>
      </div>

      {log.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
          No audit events yet. Actions will be logged as they happen.
        </p>
      ) : (
        <div className="divide-y rounded-lg border text-sm">
          {log.map((entry) => (
            <div key={entry.id} className="grid grid-cols-[1fr_auto] gap-4 px-4 py-3">
              <div className="min-w-0">
                <div className="font-medium">
                  {entry.actor_id ? (userMap.get(entry.actor_id) ?? "Unknown") : "System"}{" "}
                  <span className="text-muted-foreground font-normal">
                    {entry.action} {entry.entity_type}
                  </span>
                </div>
                {entry.changes && Object.keys(entry.changes).length > 0 && (
                  <div className="text-muted-foreground mt-1 truncate text-xs">
                    {Object.entries(entry.changes)
                      .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
                      .join(" · ")}
                  </div>
                )}
              </div>
              <div className="text-muted-foreground shrink-0 text-xs">
                {relativeTime(entry.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
