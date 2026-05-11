import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";

interface Deal {
  id: string;
  name: string;
  description: string | null;
  stage: Stage;
  owner_id: string | null;
  last_activity_at: string;
}

interface Props {
  deals: Deal[];
  userLookup: Record<string, { displayName: string | null; email: string }>;
}

export function DealsKanban({ deals, userLookup }: Props) {
  return (
    <div className="-mx-2 flex gap-3 overflow-x-auto pb-4">
      {STAGES.map((stage) => {
        const stageDeals = deals.filter((d) => d.stage === stage.value);
        return (
          <section
            key={stage.value}
            className="bg-muted/30 flex w-64 shrink-0 flex-col rounded-lg border"
          >
            <header className="flex items-center justify-between border-b px-3 py-2.5">
              <span className="text-sm font-semibold">{STAGE_LABEL[stage.value]}</span>
              <Badge variant="muted">{stageDeals.length}</Badge>
            </header>
            <div className="flex-1 space-y-2 p-2">
              {stageDeals.map((deal) => {
                const owner = deal.owner_id ? userLookup[deal.owner_id] : null;
                return (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    className="bg-card hover:border-foreground/30 block rounded-md border p-3 transition-colors"
                  >
                    <div className="text-sm font-medium">{deal.name}</div>
                    {deal.description && (
                      <div className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                        {deal.description}
                      </div>
                    )}
                    <div className="text-muted-foreground mt-2 flex items-center justify-between text-xs">
                      <span className="truncate">
                        {owner ? (owner.displayName ?? owner.email) : "Unassigned"}
                      </span>
                      <span>{relativeTime(deal.last_activity_at)}</span>
                    </div>
                  </Link>
                );
              })}
              {stageDeals.length === 0 && (
                <div className="text-muted-foreground rounded-md border border-dashed p-4 text-center text-xs">
                  Empty
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
