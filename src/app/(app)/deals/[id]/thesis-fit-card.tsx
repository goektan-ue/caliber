"use client";

import { useState, useTransition } from "react";
import { RefreshCw, Sparkles } from "lucide-react";

import { rescoreThesisFit } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  dealId: string;
  score: number | null;
  explanation: string | null;
  scoredAt: string | null;
}

export function ThesisFitCard({ dealId, score, explanation, scoredAt }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleRescore() {
    setError(null);
    const fd = new FormData();
    fd.set("deal_id", dealId);
    startTransition(async () => {
      const result = await rescoreThesisFit(fd);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Thesis fit
        </h2>
        <button
          type="button"
          onClick={handleRescore}
          disabled={isPending}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
          title="Re-score against the firm's thesis"
        >
          <RefreshCw className={cn("size-3", isPending && "animate-spin")} />
          {isPending ? "Scoring…" : "Score"}
        </button>
      </div>

      {score === null ? (
        <div className="bg-muted/40 mt-3 flex items-start gap-2 rounded-md p-3 text-xs">
          <Sparkles className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
          <span className="text-muted-foreground leading-relaxed">
            Not scored yet. Click <strong className="text-foreground">Score</strong> to evaluate
            this deal against your firm&apos;s investment thesis.
          </span>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex items-baseline gap-2">
            <span className={cn("text-3xl font-semibold tracking-tight", scoreColor(score))}>
              {score}
            </span>
            <span className="text-muted-foreground text-xs">/ 100</span>
            <span className={cn("ml-2 text-xs", scoreColor(score))}>{scoreLabel(score)}</span>
          </div>
          <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
            <div
              className={cn("h-full transition-all", scoreBgColor(score))}
              style={{ width: `${score}%` }}
            />
          </div>
          {explanation && (
            <p className="text-muted-foreground text-xs leading-relaxed">{explanation}</p>
          )}
          {scoredAt && (
            <p className="text-muted-foreground/60 text-[10px]">
              Scored {new Date(scoredAt).toLocaleDateString()}
            </p>
          )}
        </div>
      )}

      {error && <p className="text-destructive mt-2 text-xs">{error}</p>}
    </section>
  );
}

function scoreLabel(s: number): string {
  if (s >= 85) return "Strong fit";
  if (s >= 65) return "Plausible fit";
  if (s >= 40) return "Partial fit";
  return "Weak fit";
}

function scoreColor(s: number): string {
  if (s >= 85) return "text-emerald-600 dark:text-emerald-400";
  if (s >= 65) return "text-amber-600 dark:text-amber-400";
  return "text-muted-foreground";
}

function scoreBgColor(s: number): string {
  if (s >= 85) return "bg-emerald-500";
  if (s >= 65) return "bg-amber-500";
  return "bg-stone-400";
}
