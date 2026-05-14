"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Bot, Clock, MessageSquare, Trash2 } from "lucide-react";

import { createComment, deleteComment } from "@/lib/actions/comments";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

interface Comment {
  id: string;
  author_type: "user" | "ai";
  author_id: string | null;
  body_md: string;
  created_at: string;
}

interface HistoryEvent {
  id: string;
  event_type: string;
  from_value: string | null;
  to_value: string | null;
  actor_id: string | null;
  created_at: string;
}

interface UserLookup {
  [userId: string]: { displayName: string | null; email: string };
}

interface Props {
  dealId: string;
  comments: Comment[];
  history?: HistoryEvent[];
  userLookup: UserLookup;
  currentUserId: string;
}

type ActivityItem =
  | { kind: "comment"; data: Comment; at: string }
  | { kind: "history"; data: HistoryEvent; at: string };

export function CommentsSection({
  dealId,
  comments,
  history = [],
  userLookup,
  currentUserId,
}: Props) {
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const items: ActivityItem[] = [
    ...comments.map((c) => ({ kind: "comment" as const, data: c, at: c.created_at })),
    ...history.map((h) => ({ kind: "history" as const, data: h, at: h.created_at })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("body", body);
    startTransition(async () => {
      setError(null);
      const result = await createComment(fd);
      if (!result.ok) setError(result.error);
      else setBody("");
    });
  }

  return (
    <div className="space-y-6">
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Activity
      </h2>

      <div className="space-y-5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <MessageSquare className="text-muted-foreground/60 size-6" />
            <p className="text-muted-foreground text-sm">
              No activity yet. Add a comment to start the trail.
            </p>
          </div>
        ) : (
          items.map((item) =>
            item.kind === "comment" ? (
              <CommentRow
                key={`c-${item.data.id}`}
                comment={item.data}
                userLookup={userLookup}
                currentUserId={currentUserId}
                dealId={dealId}
              />
            ) : (
              <HistoryRow key={`h-${item.data.id}`} event={item.data} userLookup={userLookup} />
            ),
          )
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-card focus-within:ring-ring/30 space-y-3 rounded-lg border p-4 transition focus-within:ring-2"
      >
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          rows={3}
          disabled={isPending}
          className="border-0 px-0 shadow-none focus-visible:ring-0"
        />
        <div className="flex items-center justify-between">
          {error ? (
            <p className="text-destructive text-sm">{error}</p>
          ) : (
            <p className="text-muted-foreground text-xs">Markdown supported.</p>
          )}
          <Button type="submit" size="sm" disabled={isPending || !body.trim()}>
            {isPending ? "Posting…" : "Post"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function CommentRow({
  comment,
  userLookup,
  currentUserId,
  dealId,
}: {
  comment: Comment;
  userLookup: UserLookup;
  currentUserId: string;
  dealId: string;
}) {
  const isAi = comment.author_type === "ai";
  const author = comment.author_id ? userLookup[comment.author_id] : null;
  const authorName = isAi ? "Caliber AI" : (author?.displayName ?? author?.email ?? "Unknown");
  const canDelete = !isAi && comment.author_id === currentUserId;
  const [confirm, setConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 3000);
      return;
    }
    const fd = new FormData();
    fd.set("comment_id", comment.id);
    fd.set("deal_id", dealId);
    startTransition(async () => {
      await deleteComment(fd);
    });
  }

  return (
    <article className="group flex gap-3">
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
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className={cn(
                "ml-auto rounded p-1 text-xs transition",
                confirm
                  ? "bg-destructive/15 text-destructive opacity-100"
                  : "hover:bg-destructive/10 hover:text-destructive text-muted-foreground opacity-0 group-hover:opacity-100",
              )}
              title={confirm ? "Click again to confirm" : "Delete comment"}
            >
              <Trash2 className="size-3" />
            </button>
          )}
        </div>
        <div className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{comment.body_md}</div>
      </div>
    </article>
  );
}

function HistoryRow({ event, userLookup }: { event: HistoryEvent; userLookup: UserLookup }) {
  const actor = event.actor_id ? userLookup[event.actor_id] : null;
  const actorName = actor?.displayName ?? actor?.email ?? "Someone";

  let summary: React.ReactNode = null;

  if (event.event_type === "stage_change") {
    summary = (
      <>
        <span className="font-medium">{actorName}</span> moved this from{" "}
        <span className="font-medium">
          {STAGE_LABEL[event.from_value as Stage] ?? event.from_value ?? "—"}
        </span>{" "}
        <ArrowRight className="inline size-3 align-text-bottom" />{" "}
        <span className="font-medium">
          {STAGE_LABEL[event.to_value as Stage] ?? event.to_value ?? "—"}
        </span>
      </>
    );
  } else if (event.event_type === "owner_change") {
    summary = (
      <>
        <span className="font-medium">{actorName}</span> reassigned the deal owner
      </>
    );
  } else if (event.event_type === "status_change") {
    summary = (
      <>
        <span className="font-medium">{actorName}</span> changed status to{" "}
        <span className="font-medium">{event.to_value}</span>
      </>
    );
  } else if (event.event_type === "created") {
    summary = (
      <>
        <span className="font-medium">{actorName}</span> created the deal
      </>
    );
  } else {
    summary = (
      <>
        <span className="font-medium">{actorName}</span> {event.event_type.replace(/_/g, " ")}
      </>
    );
  }

  return (
    <div className="text-muted-foreground flex items-center gap-3 text-xs">
      <Clock className="size-3.5 shrink-0" />
      <span className="flex-1">{summary}</span>
      <span>{relativeTime(event.created_at)}</span>
    </div>
  );
}
