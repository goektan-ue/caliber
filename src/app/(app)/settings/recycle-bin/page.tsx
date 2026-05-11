import { Trash2 } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { StageBadge } from "@/components/ui/stage-badge";
import { type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";

import { RestoreDealButton } from "./restore-button";

export const dynamic = "force-dynamic";

interface DeletedDeal {
  id: string;
  name: string;
  stage: Stage;
  deleted_at: string;
}

export default async function RecycleBinPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();
  const { data: rawDeals } = await supabase
    .from("deals")
    .select("id, name, stage, deleted_at")
    .eq("org_id", membership.org.id)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })
    .limit(100);

  const deletedDeals = (rawDeals ?? []) as DeletedDeal[];

  return (
    <div>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Recycle bin</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Deals archived in the last 30 days. Restore brings them back to the pipeline at the same
          stage they were in.
        </p>
      </header>

      <div className="mt-8">
        {deletedDeals.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
            <Trash2 className="text-muted-foreground/60 size-6" />
            <p className="text-muted-foreground text-sm">Nothing in the recycle bin.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr className="text-muted-foreground text-left text-xs tracking-wider uppercase">
                  <th className="px-4 py-3 font-medium">Deal</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium">Deleted</th>
                  <th className="w-32 px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {deletedDeals.map((deal) => (
                  <tr key={deal.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{deal.name}</td>
                    <td className="px-4 py-3">
                      <StageBadge stage={deal.stage} />
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {relativeTime(deal.deleted_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RestoreDealButton dealId={deal.id} dealName={deal.name} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
