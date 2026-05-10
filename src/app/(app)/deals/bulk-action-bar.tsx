"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";

import { bulkUpdateStage } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";

interface Props {
  selectedIds: string[];
  onClear: () => void;
}

export function BulkActionBar({ selectedIds, onClear }: Props) {
  const [stage, setStage] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (selectedIds.length === 0) return null;

  function handleStageChange(value: string) {
    setStage(value);
    if (!value) return;
    const fd = new FormData();
    fd.set("deal_ids", selectedIds.join(","));
    fd.set("stage", value);
    startTransition(async () => {
      setError(null);
      const result = await bulkUpdateStage(fd);
      if (!result.ok) {
        setError(result.error);
      } else {
        setStage("");
        onClear();
      }
    });
  }

  return (
    <div className="bg-foreground text-background fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border px-4 py-2 shadow-2xl">
      <span className="text-sm font-medium">{selectedIds.length} selected</span>
      <Select value={stage} onValueChange={handleStageChange} disabled={isPending}>
        <SelectTrigger className="bg-background text-foreground h-8 w-[180px] border-0 text-xs">
          <SelectValue placeholder={isPending ? "Updating…" : "Move to stage…"} />
        </SelectTrigger>
        <SelectContent>
          {STAGES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {STAGE_LABEL[s.value as Stage]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <span className="text-destructive text-xs">{error}</span>}
      <button
        type="button"
        onClick={onClear}
        className="hover:bg-background/10 rounded-full p-1"
        aria-label="Clear selection"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
