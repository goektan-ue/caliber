"use client";

import { useState, useTransition } from "react";
import { MessageSquare, Trash2 } from "lucide-react";

import { createContactNote, deleteContactNote } from "@/lib/actions/contact-notes";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { relativeTime } from "@/lib/utils/date";

interface Note {
  id: string;
  author_id: string | null;
  body_md: string;
  created_at: string;
}

interface Props {
  contactId: string;
  currentUserId: string;
  notes: Note[];
  userLookup: Record<string, { displayName: string | null; email: string }>;
}

export function ContactNotesSection({ contactId, currentUserId, notes, userLookup }: Props) {
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    const fd = new FormData();
    fd.set("contact_id", contactId);
    fd.set("body", body);
    startTransition(async () => {
      setError(null);
      const result = await createContactNote(fd);
      if (!result.ok) setError(result.error);
      else setBody("");
    });
  }

  return (
    <section>
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Notes
      </h2>

      <div className="mt-4 space-y-5">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-12 text-center">
            <MessageSquare className="text-muted-foreground/60 size-6" />
            <p className="text-muted-foreground text-sm">
              No notes yet. Add the first one — meeting recap, intro, anything worth remembering.
            </p>
          </div>
        ) : (
          notes.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              contactId={contactId}
              isOwner={note.author_id === currentUserId}
              userLookup={userLookup}
            />
          ))
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-card focus-within:ring-ring/30 mt-6 space-y-3 rounded-lg border p-4 transition focus-within:ring-2"
      >
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a note about this contact…"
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
            {isPending ? "Posting…" : "Post note"}
          </Button>
        </div>
      </form>
    </section>
  );
}

function NoteRow({
  note,
  contactId,
  isOwner,
  userLookup,
}: {
  note: Note;
  contactId: string;
  isOwner: boolean;
  userLookup: Record<string, { displayName: string | null; email: string }>;
}) {
  const [isPending, startTransition] = useTransition();
  const author = note.author_id ? userLookup[note.author_id] : null;
  const authorName = author?.displayName ?? author?.email ?? "Unknown";

  function handleDelete() {
    if (!confirm("Delete this note?")) return;
    const fd = new FormData();
    fd.set("note_id", note.id);
    fd.set("contact_id", contactId);
    startTransition(async () => {
      await deleteContactNote(fd);
    });
  }

  return (
    <article className="group flex gap-3">
      <Avatar name={author?.displayName ?? null} email={author?.email ?? ""} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{authorName}</span>
          <span className="text-muted-foreground text-xs">{relativeTime(note.created_at)}</span>
        </div>
        <div className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{note.body_md}</div>
      </div>
      {isOwner && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="hover:bg-destructive/10 hover:text-destructive rounded p-1 opacity-0 transition group-hover:opacity-100"
          aria-label="Delete note"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </article>
  );
}
