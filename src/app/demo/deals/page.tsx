import Link from "next/link";
import { Bookmark, Globe, Inbox, LayoutGrid, Lock, Plus, Table, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StageBadge } from "@/components/ui/stage-badge";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { DEMO_DEALS, DEMO_USER_LOOKUP } from "@/lib/demo/data";
import { relativeTime } from "@/lib/utils/date";

interface SearchParams {
  stage?: string;
  view?: string;
  q?: string;
}

export default async function DemoDealsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const stageFilter = params.stage as Stage | undefined;
  const view = params.view === "kanban" ? "kanban" : "table";
  const query = params.q?.trim() ?? "";
  const queryLower = query.toLowerCase();

  const filtered = DEMO_DEALS.filter((d) => {
    if (stageFilter && d.stage !== stageFilter) return false;
    if (queryLower) {
      const haystack = `${d.name} ${d.description ?? ""}`.toLowerCase();
      if (!haystack.includes(queryLower)) return false;
    }
    return true;
  });

  const counts = STAGES.reduce(
    (acc, s) => {
      acc[s.value] = DEMO_DEALS.filter((d) => d.stage === s.value).length;
      return acc;
    },
    {} as Record<Stage, number>,
  );
  const totalCount = DEMO_DEALS.length;

  return (
    <div
      className={
        view === "kanban" ? "mx-auto w-full px-8 py-10" : "container mx-auto max-w-7xl px-8 py-10"
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Deals</h1>
          <p className="text-muted-foreground mt-1 text-sm">{totalCount} deals in pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-muted flex rounded-md p-0.5">
            <Link
              href={{
                pathname: "/demo/deals",
                query: { ...(stageFilter && { stage: stageFilter }) },
              }}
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
                pathname: "/demo/deals",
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
          <Button variant="outline" size="sm" disabled>
            <Upload className="size-3.5" />
            Export CSV
          </Button>
          <Button disabled>
            <Plus className="size-4" />
            New deal
          </Button>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <StagePill href="/demo/deals" label="All" count={totalCount} active={!stageFilter} />
        {STAGES.map((s) => (
          <StagePill
            key={s.value}
            href={`/demo/deals?stage=${s.value}`}
            label={s.label}
            count={counts[s.value] ?? 0}
            active={stageFilter === s.value}
          />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground flex items-center gap-1 text-xs">
          <Bookmark className="size-3" />
          Views:
        </span>
        <SavedViewPill href="/demo/deals?stage=lead" label="Fresh leads" shared />
        <SavedViewPill href="/demo/deals?stage=due_diligence" label="My DD pipeline" />
        <SavedViewPill href="/demo/deals?view=kanban" label="Team Kanban" shared />
      </div>

      <form className="mt-4">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search by deal name or description…"
          className="max-w-sm"
        />
        {stageFilter && <input type="hidden" name="stage" value={stageFilter} />}
        {view === "kanban" && <input type="hidden" name="view" value="kanban" />}
      </form>

      {view === "kanban" ? <DealsKanban deals={filtered} /> : <DealsTable deals={filtered} />}
    </div>
  );
}

function SavedViewPill({ href, label, shared }: { href: string; label: string; shared?: boolean }) {
  return (
    <Link
      href={href}
      className="bg-muted/50 hover:bg-muted text-foreground inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs transition-colors"
    >
      {shared ? (
        <Globe className="text-muted-foreground size-2.5" />
      ) : (
        <Lock className="text-muted-foreground size-2.5" />
      )}
      {label}
    </Link>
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

function DealsTable({ deals }: { deals: typeof DEMO_DEALS }) {
  if (deals.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
        <Inbox className="text-muted-foreground/60 size-6" />
        <p className="text-muted-foreground text-sm">No deals at this stage.</p>
      </div>
    );
  }
  return (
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
            const owner = deal.owner_id ? DEMO_USER_LOOKUP[deal.owner_id] : null;
            return (
              <tr key={deal.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <Link
                    href={`/demo/deals/${deal.id}`}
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
                  <StageBadge stage={deal.stage} />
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
  );
}

function DealsKanban({ deals }: { deals: typeof DEMO_DEALS }) {
  return (
    <div className="-mx-2 mt-6 flex gap-3 overflow-x-auto pb-4">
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
                const owner = deal.owner_id ? DEMO_USER_LOOKUP[deal.owner_id] : null;
                return (
                  <Link
                    key={deal.id}
                    href={`/demo/deals/${deal.id}`}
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
