"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";

import { updateDealSource } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SOURCE_LABEL, SOURCE_TYPES, type SourceType } from "@/lib/constants/deal-fields";

interface Props {
  dealId: string;
  sourceType: string | null;
  sourceNotes: string | null;
  originatorName: string | null;
}

const SELECT_CLASS =
  "border-input focus-visible:ring-ring h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-sm focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

export function SourceCard({ dealId, sourceType, sourceNotes, originatorName }: Props) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("deal_id", dealId);
    startTransition(async () => {
      setError(null);
      const result = await updateDealSource(formData);
      if (!result.ok) setError(result.error);
      else setEditing(false);
    });
  }

  if (editing) {
    return (
      <form action={handleSubmit} className="space-y-3">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Edit source
        </h2>
        <div className="space-y-1">
          <Label className="text-xs">Source type</Label>
          <select
            name="source_type"
            defaultValue={sourceType ?? ""}
            disabled={isPending}
            className={SELECT_CLASS}
          >
            <option value="">—</option>
            {SOURCE_TYPES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Source notes</Label>
          <Textarea
            name="source_notes"
            rows={3}
            defaultValue={sourceNotes ?? ""}
            placeholder="How did this deal come in? (e.g., met founder at Bio€quity 2026)"
            disabled={isPending}
          />
        </div>
        {error && <p className="text-destructive text-xs">{error}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Saving…" : "Save"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditing(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  const sourceLabel = sourceType ? SOURCE_LABEL[sourceType as SourceType] : null;
  const hasContent = sourceLabel || sourceNotes || originatorName;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Source
        </h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-muted-foreground hover:text-foreground rounded p-1 transition"
          aria-label="Edit source"
        >
          <Pencil className="size-3.5" />
        </button>
      </div>
      {hasContent ? (
        <dl className="mt-3 space-y-3 text-sm">
          {sourceLabel && (
            <div>
              <dt className="text-muted-foreground text-xs">Type</dt>
              <dd className="mt-0.5">{sourceLabel}</dd>
            </div>
          )}
          {originatorName && (
            <div>
              <dt className="text-muted-foreground text-xs">Originator</dt>
              <dd className="mt-0.5">{originatorName}</dd>
            </div>
          )}
          {sourceNotes && (
            <div>
              <dt className="text-muted-foreground text-xs">Notes</dt>
              <dd className="mt-0.5 whitespace-pre-wrap">{sourceNotes}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="text-muted-foreground mt-3 text-xs italic">Not set yet.</p>
      )}
    </div>
  );
}
