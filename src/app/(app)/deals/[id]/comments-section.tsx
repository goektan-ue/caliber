"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";

import { createComment } from "@/lib/actions/comments";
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

      <div className="space-y-4">
        {comments.map((c) => {
          const author = c.author_id ? userLookup[c.author_id] : null;
          const authorName =
            c.author_type === "ai"
              ? "Caliber AI"
              : (author?.displayName ?? author?.email ?? "Unknown");

          return (
            <article key={c.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-2 text-xs">
                {c.author_type === "ai" && <Sparkles className="size-3.5" />}
                <span className="font-medium">{authorName}</span>
                <span className="text-muted-foreground">{relativeTime(c.created_at)}</span>
                {c.author_type === "ai" && (
                  <span className="text-muted-foreground">· assessment</span>
                )}
              </div>
              <div className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{c.body_md}</div>
            </article>
          );
        })}
        {comments.length === 0 && (
          <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">
            No activity yet. Add a comment to start the trail.
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          rows={3}
          disabled={isPending}
        />
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={isPending || !body.trim()}>
            {isPending ? "Posting…" : "Post"}
          </Button>
        </div>
      </form>
    </div>
  );
}
