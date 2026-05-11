import { ReportsCharts } from "@/app/(app)/reports/reports-charts";
import { STAGES, type Stage } from "@/lib/constants/stages";
import { SOURCE_LABEL, type SourceType } from "@/lib/constants/deal-fields";
import { DEMO_DEALS } from "@/lib/demo/data";

export default function DemoReportsPage() {
  const total = DEMO_DEALS.length;

  const funnel = STAGES.map((s) => ({
    stage: s.label,
    count: DEMO_DEALS.filter((d) => d.stage === s.value).length,
  }));

  const aging = STAGES.filter((s) => s.value !== "passed" && s.value !== "portfolio").map((s) => {
    const inStage = DEMO_DEALS.filter((d) => d.stage === s.value);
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

  const sourceMap = new Map<string, number>();
  for (const d of DEMO_DEALS) {
    if (!d.source_type) continue;
    sourceMap.set(d.source_type, (sourceMap.get(d.source_type) ?? 0) + 1);
  }
  const sources = Array.from(sourceMap.entries())
    .map(([key, count]) => ({
      source: SOURCE_LABEL[key as SourceType] ?? key,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const weeklyActivity = buildWeeklySeries(
    DEMO_DEALS.map((d) => d.created_at),
    12,
  );

  const passRate =
    total === 0
      ? 0
      : Math.round((DEMO_DEALS.filter((d) => d.stage === "passed").length / total) * 100);
  const portfolioRate =
    total === 0
      ? 0
      : Math.round((DEMO_DEALS.filter((d) => d.stage === "portfolio").length / total) * 100);
  const totalAum = DEMO_DEALS.filter((d) => d.stage === "portfolio" && d.deal_size_usd).reduce(
    (acc, d) => acc + (d.deal_size_usd ?? 0),
    0,
  );

  return (
    <div className="container mx-auto max-w-6xl px-8 py-10">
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
