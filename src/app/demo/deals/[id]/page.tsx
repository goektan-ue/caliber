import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  MessageSquare,
  Sparkles,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import {
  CONTACT_ROLE_LABEL,
  NDA_STATUSES,
  PRIORITIES,
  SOURCE_LABEL,
  type ContactRole,
  type SourceType,
} from "@/lib/constants/deal-fields";
import { getDemoDeal, DEMO_USER_LOOKUP } from "@/lib/demo/data";
import { formatDate, relativeTime } from "@/lib/utils/date";

export default async function DemoDealDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deal = getDemoDeal(id);
  if (!deal) notFound();

  const owner = deal.owner_id ? DEMO_USER_LOOKUP[deal.owner_id] : null;
  const ndaLabel = NDA_STATUSES.find((n) => n.value === deal.nda_status)?.label;
  const priorityLabel = PRIORITIES.find((p) => p.value === deal.priority)?.label;
  const sourceLabel = deal.source_type ? SOURCE_LABEL[deal.source_type as SourceType] : null;

  // Build unified activity timeline.
  const activity = [
    ...deal.comments.map((c) => ({ kind: "comment" as const, at: c.created_at, data: c })),
    ...deal.history.map((h) => ({ kind: "history" as const, at: h.created_at, data: h })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  return (
    <div className="container mx-auto max-w-6xl px-8 py-10">
      <Link
        href="/demo/deals"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-3.5" />
        Back to deals
      </Link>

      <div className="mt-3 flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{deal.name}</h1>
        {deal.description && <p className="text-muted-foreground">{deal.description}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Pill label="Stage" value={STAGE_LABEL[deal.stage as Stage]} />
          <Pill label="Owner" value={owner ? (owner.displayName ?? owner.email) : "Unassigned"} />
          {priorityLabel && <Pill label="Priority" value={priorityLabel} />}
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-8">
          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Details
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              {deal.website && (
                <Row
                  label="Website"
                  value={
                    <a
                      href={deal.website}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-foreground inline-flex items-center gap-1 break-all"
                    >
                      {deal.website}
                      <ExternalLink className="size-3" />
                    </a>
                  }
                />
              )}
              {deal.country && <Row label="Country" value={deal.country} />}
              <Row label="Created" value={formatDate(deal.created_at)} />
            </dl>
          </section>

          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Supporting info
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              {deal.sector && <Row label="Sector" value={deal.sector} />}
              {deal.round && <Row label="Round" value={deal.round} />}
              {deal.deal_size_usd !== null && (
                <Row label="Deal size" value={formatUsd(deal.deal_size_usd)} />
              )}
              {ndaLabel && <Row label="NDA" value={ndaLabel} />}
            </dl>
          </section>

          {(sourceLabel || deal.source_notes) && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Source
              </h2>
              <dl className="mt-3 space-y-3 text-sm">
                {sourceLabel && <Row label="Type" value={sourceLabel} />}
                {owner && <Row label="Originator" value={owner.displayName ?? owner.email} />}
                {deal.source_notes && (
                  <Row
                    label="Notes"
                    value={<span className="whitespace-pre-wrap">{deal.source_notes}</span>}
                  />
                )}
              </dl>
            </section>
          )}

          {deal.tags.length > 0 && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Tags
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {deal.tags.map((t) => (
                  <Badge key={t} variant="muted">
                    {t}
                  </Badge>
                ))}
              </div>
            </section>
          )}

          {deal.files.length > 0 && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Files
              </h2>
              <div className="mt-3 space-y-1">
                {deal.files.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 rounded-md p-1.5 text-xs">
                    <FileText className="text-muted-foreground size-3.5 shrink-0" />
                    <span className="truncate">{f.filename}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              AI tools
            </h2>
            <div className="mt-3">
              <Button variant="outline" size="sm" className="w-full justify-start" disabled>
                <Sparkles className="size-3.5" />
                Generate IC memo
              </Button>
              <p className="text-muted-foreground mt-2 text-xs">
                Sign up to enable AI features with your own Anthropic key.
              </p>
            </div>
          </section>
        </aside>

        <div className="space-y-12">
          {deal.contacts.length > 0 && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Contacts
              </h2>
              <div className="mt-4 space-y-2">
                {deal.contacts.map((c) => (
                  <Link
                    key={c.id}
                    href={`/demo/contacts/${c.id}`}
                    className="bg-card hover:border-foreground/30 flex items-start gap-3 rounded-lg border p-4 transition-colors"
                  >
                    <Avatar name={c.name} email={c.email ?? ""} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-medium">{c.name}</span>
                        {c.role && (
                          <span className="text-muted-foreground text-xs">
                            · {CONTACT_ROLE_LABEL[c.role as ContactRole]}
                          </span>
                        )}
                      </div>
                      {c.title && <div className="text-muted-foreground text-xs">{c.title}</div>}
                      {c.email && (
                        <div className="text-muted-foreground mt-1 text-xs">{c.email}</div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {deal.tasks.length > 0 && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Tasks
              </h2>
              <div className="mt-4 space-y-2">
                {deal.tasks.map((t) => (
                  <div key={t.id} className="bg-card flex items-start gap-3 rounded-lg border p-3">
                    {t.completed_at ? (
                      <CheckCircle2 className="text-foreground mt-0.5 size-4 shrink-0" />
                    ) : (
                      <Circle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div
                        className={
                          "text-sm " + (t.completed_at ? "text-muted-foreground line-through" : "")
                        }
                      >
                        {t.title}
                      </div>
                      {t.description && (
                        <div className="text-muted-foreground mt-1 text-xs">{t.description}</div>
                      )}
                      {t.due_date && (
                        <div className="text-muted-foreground mt-1 text-xs">
                          Due {formatDate(t.due_date)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Activity
            </h2>
            <div className="mt-4 space-y-5">
              {activity.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
                  <MessageSquare className="text-muted-foreground/60 size-6" />
                  <p className="text-muted-foreground text-sm">No activity yet.</p>
                </div>
              ) : (
                activity.map((item) =>
                  item.kind === "comment" ? (
                    <CommentRow key={`c-${item.data.id}`} comment={item.data} />
                  ) : (
                    <HistoryRow key={`h-${item.data.id}`} event={item.data} />
                  ),
                )
              )}
            </div>

            <div className="mt-6 rounded-lg border border-dashed p-4 text-center">
              <p className="text-muted-foreground text-sm">Demo mode — comments are read-only.</p>
              <Button variant="link" size="sm" asChild>
                <Link href="/sign-up">Sign up to post comments</Link>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
      <span className="text-muted-foreground text-xs tracking-wide uppercase">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function CommentRow({
  comment,
}: {
  comment: { author_type: string; author_id: string | null; body_md: string; created_at: string };
}) {
  const isAi = comment.author_type === "ai";
  const author = comment.author_id ? DEMO_USER_LOOKUP[comment.author_id] : null;
  const authorName = isAi ? "Caliber AI" : (author?.displayName ?? author?.email ?? "Unknown");

  return (
    <article className="flex gap-3">
      {isAi ? (
        <div className="bg-foreground text-background flex size-9 shrink-0 items-center justify-center rounded-full">
          <Bot className="size-4" />
        </div>
      ) : (
        <Avatar name={author?.displayName ?? null} email={author?.email ?? ""} size="md" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{authorName}</span>
          <span className="text-muted-foreground text-xs">{relativeTime(comment.created_at)}</span>
          {isAi && <span className="text-muted-foreground text-xs">· assessment</span>}
        </div>
        <div className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{comment.body_md}</div>
      </div>
    </article>
  );
}

function HistoryRow({
  event,
}: {
  event: {
    event_type: string;
    from_value: string | null;
    to_value: string | null;
    actor_id: string | null;
    created_at: string;
  };
}) {
  const actor = event.actor_id ? DEMO_USER_LOOKUP[event.actor_id] : null;
  const actorName = actor?.displayName ?? actor?.email ?? "Someone";
  return (
    <div className="text-muted-foreground flex items-center gap-3 text-xs">
      <Clock className="size-3.5 shrink-0" />
      <span className="flex-1">
        <span className="font-medium">{actorName}</span>{" "}
        {event.event_type === "stage_change" ? (
          <>
            moved this from{" "}
            <span className="font-medium">
              {STAGE_LABEL[event.from_value as Stage] ?? event.from_value}
            </span>{" "}
            <ArrowRight className="inline size-3 align-text-bottom" />{" "}
            <span className="font-medium">
              {STAGE_LABEL[event.to_value as Stage] ?? event.to_value}
            </span>
          </>
        ) : (
          event.event_type.replace(/_/g, " ")
        )}
      </span>
      <span>{relativeTime(event.created_at)}</span>
    </div>
  );
}

function formatUsd(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}k`;
  return `$${amount.toLocaleString()}`;
}
