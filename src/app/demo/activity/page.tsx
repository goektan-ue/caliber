import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  FileText,
  Mail,
  MessageSquare,
  Sparkles,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { StageBadge } from "@/components/ui/stage-badge";
import { STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import {
  DEMO_TEAM,
  DEMO_USER_LOOKUP,
  getDemoActivityFeed,
  type DemoActivityEvent,
} from "@/lib/demo/data";
import { relativeTime } from "@/lib/utils/date";

export default async function DemoActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ actor?: string }>;
}) {
  const params = await searchParams;
  const selectedActor = params.actor ?? null;
  const events = getDemoActivityFeed(selectedActor);

  return (
    <div className="container mx-auto max-w-5xl px-8 py-10">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <Activity className="size-7" />
            Activity
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Stage transitions, comments, inbound emails, uploads — unified across the team.
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_220px]">
        <div>
          <div className="text-muted-foreground mb-4 flex items-center justify-between rounded-md border border-dashed p-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-muted-foreground/30 inline-block size-2 rounded-full" />
              <span>Auto-refresh disabled in demo. Sign up to enable live updates.</span>
            </div>
          </div>

          {events.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed py-16 text-center text-sm">
              No activity for this filter.
            </div>
          ) : (
            <ol className="space-y-1">
              {events.map((e) => (
                <ActivityRow key={e.event_id} event={e} />
              ))}
            </ol>
          )}
        </div>

        <aside className="space-y-4">
          <div>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Filter by user
            </h2>
            <div className="mt-2 space-y-1">
              <Link
                href="/demo/activity"
                className={
                  "block w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors " +
                  (!selectedActor
                    ? "bg-foreground text-background font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground")
                }
              >
                Everyone
              </Link>
              {DEMO_TEAM.map((m) => (
                <Link
                  href={`/demo/activity?actor=${m.userId}`}
                  key={m.userId}
                  className={
                    "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors " +
                    (selectedActor === m.userId
                      ? "bg-foreground text-background font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  <Avatar name={m.displayName} email={m.email} size="xs" />
                  <span className="truncate">{m.displayName}</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ActivityRow({ event }: { event: DemoActivityEvent }) {
  const actor = event.actor_id ? DEMO_USER_LOOKUP[event.actor_id] : null;
  const Icon = iconForKind(event.kind);

  return (
    <li className="hover:bg-muted/40 group flex gap-3 rounded-md px-2 py-3 transition-colors">
      <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
          {actor ? (
            <span className="font-medium">{actor.displayName ?? actor.email}</span>
          ) : event.kind === "email_in" ? (
            <span className="text-muted-foreground font-medium">Inbox</span>
          ) : event.kind === "ai_comment" ? (
            <span className="font-medium">Caliber AI</span>
          ) : (
            <span className="text-muted-foreground font-medium">System</span>
          )}
          <span className="text-muted-foreground">{event.summary}</span>
          {event.deal_name && event.deal_id && (
            <>
              <span className="text-muted-foreground">on</span>
              <Link
                href={`/demo/deals/${event.deal_id}`}
                className="text-foreground font-medium hover:underline"
              >
                {event.deal_name}
              </Link>
            </>
          )}
          <span className="text-muted-foreground ml-auto text-xs">
            {relativeTime(event.created_at)}
          </span>
        </div>

        {event.kind === "stage_change" && event.from_value && event.to_value && (
          <div className="mt-1.5 flex items-center gap-2 text-xs">
            <StageBadgeIfKnown value={event.from_value} />
            <ArrowRight className="text-muted-foreground size-3" />
            <StageBadgeIfKnown value={event.to_value} />
          </div>
        )}

        {event.detail && (
          <p className="text-muted-foreground mt-1.5 line-clamp-2 text-sm leading-relaxed">
            {event.detail}
          </p>
        )}
      </div>
    </li>
  );
}

function StageBadgeIfKnown({ value }: { value: string }) {
  return STAGE_VALUES.includes(value as Stage) ? (
    <StageBadge stage={value as Stage} />
  ) : (
    <span className="bg-secondary text-secondary-foreground rounded px-2 py-0.5 text-xs">
      {value}
    </span>
  );
}

function iconForKind(kind: string) {
  if (kind === "stage_change") return ArrowRightLeft;
  if (kind === "comment") return MessageSquare;
  if (kind === "ai_comment") return Sparkles;
  if (kind === "email_in") return Mail;
  if (kind === "file_upload") return FileText;
  return CheckCircle2;
}
