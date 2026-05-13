import Link from "next/link";
import { Inbox, LayoutGrid, Plus, Table, Upload } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { STAGES, type Stage } from "@/lib/constants/stages";

import { DealsTable } from "./deals-table";
import { DealsKanban } from "./deals-kanban";
import { SavedViewsBar, type SavedView } from "./saved-views-bar";

const PAGE_SIZE = 50;
const KANBAN_LIMIT = 500;

interface SearchParams {
  stage?: string;
  q?: string;
  view?: string;
  page?: string;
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
  const view = params.view === "kanban" ? "kanban" : "table";
  const page = Math.max(1, Number(params.page) || 1);

  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();

  let dealsQuery = supabase
    .from("deals")
    .select("id, name, description, stage, status, owner_id, last_activity_at", {
      count: "exact",
    })
    .eq("org_id", membership.org.id)
    .is("deleted_at", null)
    .order("last_activity_at", { ascending: false });

  if (stageFilter) dealsQuery = dealsQuery.eq("stage", stageFilter);
  if (query) dealsQuery = dealsQuery.ilike("name", `%${query}%`);

  // Kanban needs to show every card up to a reasonable cap; table paginates.
  if (view === "kanban") {
    dealsQuery = dealsQuery.range(0, KANBAN_LIMIT - 1);
  } else {
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    dealsQuery = dealsQuery.range(from, to);
  }

  const { data: rawDeals, count: filteredCount } = await dealsQuery;
  const deals = (rawDeals ?? []) as DealRow[];
  const total = filteredCount ?? 0;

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

  // Saved views applicable to this page (private to me + org-shared).
  const { data: rawSavedViews } = await supabase
    .from("saved_views")
    .select("id, name, is_shared, filter, user_id")
    .eq("org_id", membership.org.id)
    .eq("path", "/deals")
    .order("created_at", { ascending: true });
  const savedViews = (rawSavedViews ?? []) as SavedView[];

  const currentFilter: Record<string, string> = {};
  if (stageFilter) currentFilter.stage = stageFilter;
  if (query) currentFilter.q = query;
  if (view === "kanban") currentFilter.view = "kanban";
  const userLookup: Record<string, { displayName: string | null; email: string }> = {};
  for (const m of (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>) {
    userLookup[m.user_id] = { displayName: m.display_name, email: m.email };
  }

  return (
    <div
      className={
        view === "kanban"
          ? "mx-auto w-full px-4 py-6 md:px-8 md:py-10"
          : "container mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10"
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Deals</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {totalCount} {totalCount === 1 ? "deal" : "deals"} in pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-muted flex rounded-md p-0.5">
            <Link
              href={{ pathname: "/deals", query: { ...(stageFilter && { stage: stageFilter }) } }}
              className={
                "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors " +
                (view === "table"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              <Table className="size-3.5" />
              Table
            </Link>
            <Link
              href={{
                pathname: "/deals",
                query: { ...(stageFilter && { stage: stageFilter }), view: "kanban" },
              }}
              className={
                "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors " +
                (view === "kanban"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              <LayoutGrid className="size-3.5" />
              Kanban
            </Link>
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href="/api/export/deals">
              <Upload className="size-3.5" />
              Export CSV
            </a>
          </Button>
          <Button asChild>
            <Link href="/deals/new">
              <Plus className="size-4" />
              New deal
            </Link>
          </Button>
        </div>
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

      <SavedViewsBar
        savedViews={savedViews}
        currentUserId={membership.user.id}
        currentFilter={currentFilter}
        basePath="/deals"
      />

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
        <div className="mt-6">
          {view === "kanban" ? (
            <DealsKanban deals={deals} userLookup={userLookup} />
          ) : (
            <>
              <DealsTable deals={deals} userLookup={userLookup} />
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                hrefForPage={(p) => {
                  const sp = new URLSearchParams();
                  if (stageFilter) sp.set("stage", stageFilter);
                  if (query) sp.set("q", query);
                  if (p > 1) sp.set("page", String(p));
                  const qs = sp.toString();
                  return qs ? `/deals?${qs}` : "/deals";
                }}
              />
            </>
          )}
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
