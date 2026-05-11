"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";

import { restoreDeal } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";

export function RestoreDealButton({ dealId, dealName }: { dealId: string; dealName: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleRestore() {
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("deal_id", dealId);
      const result = await restoreDeal(fd);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="text-right">
      <Button size="sm" variant="outline" onClick={handleRestore} disabled={isPending}>
        <RotateCcw className="size-3.5" />
        {isPending ? "Restoring…" : "Restore"}
      </Button>
      {error && <p className="text-destructive mt-1 text-xs">{error}</p>}
      <span className="sr-only">{dealName}</span>
    </div>
  );
}
