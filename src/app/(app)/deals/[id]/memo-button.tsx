"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";

import { generateMemo } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";

export function MemoButton({ dealId }: { dealId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (
      !confirm(
        "Generate a full investment memo? This calls your Anthropic key and may take 20-30 seconds.",
      )
    )
      return;

    const fd = new FormData();
    fd.set("deal_id", dealId);
    startTransition(async () => {
      setError(null);
      const result = await generateMemo(fd);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={isPending}
        className="w-full justify-start"
      >
        <Sparkles className="size-3.5" />
        {isPending ? "Generating memo…" : "Generate IC memo"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
