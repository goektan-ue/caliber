import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { STAGE_LABEL, STAGES, type Stage } from "@/lib/constants/stages";
import { SOURCE_LABEL, type SourceType } from "@/lib/constants/deal-fields";

import { ReportsCharts } from "./reports-charts";

interface DealRow {
  id: string;
  stage: Stage;
  source_type: string | null;
  deal_size_usd: number | null;
  created_at: string;
  last_activity_at: string;
}

export default async function ReportsPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();
  const { data: rawDeals } = await supabase
    .from("deals")
    .select("id, stage, source_type, deal_size_usd, created_at, last_activity_at")
    .eq("org_id", membership.org.id)
    .is("deleted_at", null);

  const deals = (rawDeals ?? []) as DealRow[];
  const total = deals.length;

  // Pipeline funnel — count deals per stage.
  const funnel = STAGES.map((s) => ({
    stage: s.label,
    count: deals.filter((d) => d.stage === s.value).length,
  }));

  // Stage aging — average days deals have been at their current stage,
  // using last_activity_at as a proxy for "time entered current stage".
  const aging = STAGES.filter((s) => s.value !== "passed" && s.value !== "portfolio").map((s) => {
    const inStage = deals.filter((d) => d.stage === s.value);
    const avg =
      inStage.length === 0
        ? 0
        : inStage.reduce((acc, d) => {
            const days =
              (Date.now() - new Date(d.last_activity_at).getTime()) / (1000 * 60 * 60 * 24);
            return acc + days;
          }, 0) / inStage.length;
    return { stage: s.label, days: Math.round(avg * 10) / 10 };
  });

  // Source ROI — count of deals per source.
  const sourceMap = new Map<string, number>();
  for (const d of deals) {
    if (!d.source_type) continue;
    sourceMap.set(d.source_type, (sourceMap.get(d.source_type) ?? 0) + 1);
  }
  const sources = Array.from(sourceMap.entries())
    .map(([key, count]) => ({
      source: SOURCE_LABEL[key as SourceType] ?? key,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  // Activity — deals created per week (last 12 weeks).
  const weeklyActivity = buildWeeklySeries(
    deals.map((d) => d.created_at),
    12,
  );

  // Headline numbers.
  const passRate =
    total === 0 ? 0 : Math.round((deals.filter((d) => d.stage === "passed").length / total) * 100);
  const portfolioRate =
    total === 0
      ? 0
      : Math.round((deals.filter((d) => d.stage === "portfolio").length / total) * 100);
  const totalAum = deals
    .filter((d) => d.stage === "portfolio" && d.deal_size_usd)
    .reduce((acc, d) => acc + (d.deal_size_usd ?? 0), 0);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Pipeline analytics for your firm — refreshed in real time.
        </p>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        <Stat label="Total deals" value={total.toString()} />
        <Stat label="Pass rate" value={`${passRate}%`} />
        <Stat label="Portfolio rate" value={`${portfolioRate}%`} />
        <Stat
          label="Capital deployed"
          value={
            totalAum >= 1_000_000
              ? `$${(totalAum / 1_000_000).toFixed(1)}M`
              : `$${(totalAum / 1_000).toFixed(0)}k`
          }
        />
      </div>

      <ReportsCharts funnel={funnel} aging={aging} sources={sources} activity={weeklyActivity} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card rounded-lg border p-5">
      <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {label}
      </div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
    </div>
  );
}

function buildWeeklySeries(dates: string[], weeks: number) {
  const now = new Date();
  const buckets: { week: string; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(now);
    start.setDate(start.getDate() - i * 7);
    const weekKey = `${start.getMonth() + 1}/${start.getDate()}`;
    buckets.push({ week: weekKey, count: 0 });
  }
  for (const d of dates) {
    const date = new Date(d);
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    const bucketIdx = weeks - 1 - Math.floor(diffDays / 7);
    if (bucketIdx >= 0 && bucketIdx < weeks) {
      buckets[bucketIdx].count += 1;
    }
  }
  return buckets;
}
