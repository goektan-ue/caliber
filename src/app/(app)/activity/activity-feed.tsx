"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  FileText,
  Mail,
  MessageSquare,
  Sparkles,
  XCircle,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { StageBadge } from "@/components/ui/stage-badge";
import { STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

import { fetchActivity } from "./actions";

export type ActivityEvent = {
  kind: string;
  event_id: string;
  deal_id: string | null;
  deal_name: string | null;
  actor_id: string | null;
  summary: string;
  detail: string | null;
  from_value: string | null;
  to_value: string | null;
  created_at: string;
};

export type UserLookup = Record<string, { displayName: string | null; email: string }>;

interface Props {
  initialEvents: ActivityEvent[];
  userLookup: UserLookup;
  members: Array<{ user_id: string; email: string; display_name: string | null }>;
  orgId: string;
  selectedActor: string | null;
}

const POLL_INTERVAL_MS = 15_000;

type KindFilter = "all" | "comment" | "stage_change" | "email_in" | "file_upload";

const KIND_FILTERS: Array<{ key: KindFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "comment", label: "Comments" },
  { key: "stage_change", label: "Stages" },
  { key: "email_in", label: "Emails" },
  { key: "file_upload", label: "Files" },
];

function matchesKind(kind: string, filter: KindFilter): boolean {
  if (filter === "all") return true;
  if (filter === "comment") return kind === "comment" || kind === "ai_comment";
  return kind === filter;
}

export function ActivityFeed({ initialEvents, userLookup, members, selectedActor }: Props) {
  const router = useRouter();
  const [events, setEvents] = useState<ActivityEvent[]>(initialEvents);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const seenIds = useRef(new Set(initialEvents.map((e) => e.event_id)));

  useEffect(() => {
    setEvents(initialEvents);
    seenIds.current = new Set(initialEvents.map((e) => e.event_id));
  }, [initialEvents]);

  const refresh = useCallback(async () => {
    const fresh = await fetchActivity(selectedActor);
    const newOnes = fresh.filter((e) => !seenIds.current.has(e.event_id));
    if (newOnes.length > 0) {
      for (const e of newOnes) seenIds.current.add(e.event_id);
      setEvents(fresh);
    }
  }, [selectedActor]);

  useEffect(() => {
    const id = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  function handleActorChange(actorId: string | null) {
    const url = actorId ? `/activity?actor=${actorId}` : "/activity";
    router.push(url);
  }

  const filtered = events.filter((e) => matchesKind(e.kind, kindFilter));

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_220px]">
      <div>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {KIND_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setKindFilter(f.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs transition-colors",
                kindFilter === f.key
                  ? "bg-foreground text-background font-medium"
                  : "text-muted-foreground bg-muted hover:bg-muted/80 hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed py-16 text-center text-sm">
            {events.length === 0 ? "No activity yet." : "No activity for this filter."}
          </div>
        ) : (
          <ol className="space-y-1">
            {filtered.map((e) => (
              <ActivityRow key={e.event_id} event={e} userLookup={userLookup} />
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
            <button
              type="button"
              onClick={() => handleActorChange(null)}
              className={
                "block w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors " +
                (!selectedActor
                  ? "bg-foreground text-background font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground")
              }
            >
              Everyone
            </button>
            {members.map((m) => (
              <button
                type="button"
                key={m.user_id}
                onClick={() => handleActorChange(m.user_id)}
                className={
                  "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors " +
                  (selectedActor === m.user_id
                    ? "bg-foreground text-background font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground")
                }
              >
                <Avatar name={m.display_name} email={m.email} size="xs" />
                <span className="truncate">{m.display_name ?? m.email}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function ActivityRow({ event, userLookup }: { event: ActivityEvent; userLookup: UserLookup }) {
  const actor = event.actor_id ? userLookup[event.actor_id] : null;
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
                href={`/deals/${event.deal_id}`}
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
  if (kind.startsWith("audit:delete")) return XCircle;
  if (kind.startsWith("audit:")) return CheckCircle2;
  return CheckCircle2;
}
