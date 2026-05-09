import Link from "next/link";
import { Inbox, Plus } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";

interface SearchParams {
  stage?: string;
  q?: string;
}

interface DealRow {
  id: string;
  name: string;
  description: string | null;
  stage: Stage;
  status: string;
  owner_id: string | null;
  last_activity_at: string;
}

export default async function DealsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const stageFilter = params.stage as Stage | undefined;
  const query = params.q?.trim() ?? "";

  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();

  let dealsQuery = supabase
    .from("deals")
    .select("id, name, description, stage, status, owner_id, last_activity_at")
    .eq("org_id", membership.org.id)
    .is("deleted_at", null)
    .order("last_activity_at", { ascending: false })
    .limit(200);

  if (stageFilter) dealsQuery = dealsQuery.eq("stage", stageFilter);
  if (query) dealsQuery = dealsQuery.ilike("name", `%${query}%`);

  const { data: rawDeals } = await dealsQuery;
  const deals = (rawDeals ?? []) as DealRow[];

  // Build a per-stage count for the filter pills.
  const { data: stageCounts } = await supabase
    .from("deals")
    .select("stage")
    .eq("org_id", membership.org.id)
    .is("deleted_at", null);

  const counts = (stageCounts ?? []).reduce(
    (acc, row) => {
      const stage = (row as { stage: Stage }).stage;
      acc[stage] = (acc[stage] ?? 0) + 1;
      return acc;
    },
    {} as Record<Stage, number>,
  );
  const totalCount = (stageCounts ?? []).length;

  // Owner display names — one query, then join in JS.
  const { data: rawMembers } = await supabase.rpc("list_org_members", {
    p_org_id: membership.org.id,
  });
  const userLookup: Record<string, { displayName: string | null; email: string }> = {};
  for (const m of (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>) {
    userLookup[m.user_id] = { displayName: m.display_name, email: m.email };
  }

  return (
    <div className="container mx-auto max-w-7xl px-8 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Deals</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {totalCount} {totalCount === 1 ? "deal" : "deals"} in pipeline
          </p>
        </div>
        <Button asChild>
          <Link href="/deals/new">
            <Plus className="size-4" />
            New deal
          </Link>
        </Button>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <StagePill href="/deals" label="All" count={totalCount} active={!stageFilter} />
        {STAGES.map((s) => (
          <StagePill
            key={s.value}
            href={`/deals?stage=${s.value}`}
            label={s.label}
            count={counts[s.value] ?? 0}
            active={stageFilter === s.value}
          />
        ))}
      </div>

      <form className="mt-4">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search by deal name…"
          className="max-w-sm"
        />
        {stageFilter && <input type="hidden" name="stage" value={stageFilter} />}
      </form>

      {deals.length > 0 ? (
        <div className="mt-6 overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr className="text-muted-foreground text-left text-xs tracking-wider uppercase">
                <th className="px-4 py-3 font-medium">Deal</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {deals.map((deal) => {
                const owner = deal.owner_id ? userLookup[deal.owner_id] : null;
                return (
                  <tr key={deal.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        href={`/deals/${deal.id}`}
                        className="hover:text-foreground font-medium"
                      >
                        {deal.name}
                      </Link>
                      {deal.description && (
                        <div className="text-muted-foreground line-clamp-1 text-xs">
                          {deal.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="muted">{STAGE_LABEL[deal.stage]}</Badge>
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {owner ? (owner.displayName ?? owner.email) : "—"}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {relativeTime(deal.last_activity_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center">
          <div className="bg-secondary text-secondary-foreground flex size-12 items-center justify-center rounded-full">
            <Inbox className="size-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold">
              {query || stageFilter ? "No deals match this filter" : "No deals yet"}
            </h3>
            <p className="text-muted-foreground max-w-sm text-sm">
              {query || stageFilter
                ? "Try clearing the search or pick a different stage."
                : "Forward a pitch to your inbound address, or add one manually."}
            </p>
          </div>
          {!query && !stageFilter && (
            <Button asChild size="sm">
              <Link href="/deals/new">
                <Plus className="size-4" />
                New deal
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function StagePill({
  href,
  label,
  count,
  active,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        "rounded-md px-3 py-1.5 text-sm transition-colors " +
        (active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:bg-muted hover:text-foreground")
      }
    >
      {label}
      <span className="ml-2 text-xs opacity-70">{count}</span>
    </Link>
  );
}
