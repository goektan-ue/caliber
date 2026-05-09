"use client";

import { useState, useTransition } from "react";
import { Bot, MessageSquare } from "lucide-react";

import { createComment } from "@/lib/actions/comments";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { relativeTime } from "@/lib/utils/date";

interface Comment {
  id: string;
  author_type: "user" | "ai";
  author_id: string | null;
  body_md: string;
  created_at: string;
}

interface Props {
  dealId: string;
  comments: Comment[];
  userLookup: Record<string, { displayName: string | null; email: string }>;
}

export function CommentsSection({ dealId, comments, userLookup }: Props) {
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("body", body);
    startTransition(async () => {
      setError(null);
      const result = await createComment(fd);
      if (!result.ok) {
        setError(result.error);
      } else {
        setBody("");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Activity
        </h2>
      </div>

      <div className="space-y-5">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <MessageSquare className="text-muted-foreground/60 size-6" />
            <p className="text-muted-foreground text-sm">
              No activity yet. Add a comment to start the trail.
            </p>
          </div>
        ) : (
          comments.map((c) => <CommentRow key={c.id} comment={c} userLookup={userLookup} />)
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
            <p className="text-muted-foreground text-xs">
              Markdown supported. Press Cmd+Enter to post.
            </p>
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
}: {
  comment: Comment;
  userLookup: Record<string, { displayName: string | null; email: string }>;
}) {
  const isAi = comment.author_type === "ai";
  const author = comment.author_id ? userLookup[comment.author_id] : null;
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
