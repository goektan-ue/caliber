"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Props {
  funnel: { stage: string; count: number }[];
  aging: { stage: string; days: number }[];
  sources: { source: string; count: number }[];
  activity: { week: string; count: number }[];
}

export function ReportsCharts({ funnel, aging, sources, activity }: Props) {
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <ChartCard title="Pipeline funnel" description="Deals at each stage today.">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={funnel} layout="vertical" margin={{ left: 40 }}>
            <CartesianGrid horizontal={false} strokeOpacity={0.15} />
            <XAxis type="number" stroke="currentColor" fontSize={11} />
            <YAxis
              type="category"
              dataKey="stage"
              stroke="currentColor"
              fontSize={11}
              width={100}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="count" fill="currentColor" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Stage aging"
        description="Average days since last activity per active stage."
      >
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={aging}>
            <CartesianGrid vertical={false} strokeOpacity={0.15} />
            <XAxis dataKey="stage" stroke="currentColor" fontSize={11} />
            <YAxis stroke="currentColor" fontSize={11} />
            <Tooltip content={<ChartTooltip suffix=" days" />} />
            <Bar dataKey="days" fill="currentColor" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Source breakdown" description="Where your deals come from.">
        {sources.length === 0 ? (
          <EmptyChart label="No source data yet — set source on a deal to see this." />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={sources} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid horizontal={false} strokeOpacity={0.15} />
              <XAxis type="number" stroke="currentColor" fontSize={11} />
              <YAxis
                type="category"
                dataKey="source"
                stroke="currentColor"
                fontSize={11}
                width={120}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {sources.map((_, i) => (
                  <Cell key={i} fill="currentColor" opacity={1 - i * 0.1} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard title="Inbound velocity" description="New deals added per week, last 12 weeks.">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={activity}>
            <CartesianGrid vertical={false} strokeOpacity={0.15} />
            <XAxis dataKey="week" stroke="currentColor" fontSize={11} />
            <YAxis stroke="currentColor" fontSize={11} />
            <Tooltip content={<ChartTooltip />} />
            <Line dataKey="count" stroke="currentColor" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-lg border p-6">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      <div className="text-foreground mt-4 -ml-2">{children}</div>
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  suffix = "",
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover text-popover-foreground rounded-md border px-2.5 py-1.5 text-xs shadow-md">
      {label && <div className="text-muted-foreground">{label}</div>}
      <div className="font-medium">
        {payload[0].value}
        {suffix}
      </div>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="text-muted-foreground flex h-[280px] items-center justify-center text-center text-sm">
      {label}
    </div>
  );
}
