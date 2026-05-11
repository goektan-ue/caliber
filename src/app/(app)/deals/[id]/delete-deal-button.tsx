"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { softDeleteDeal } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";

export function DeleteDealButton({ dealId, dealName }: { dealId: string; dealName: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    if (
      !confirm(
        `Delete "${dealName}"? This soft-deletes the deal — it disappears from your pipeline but can be recovered by an admin.`,
      )
    )
      return;

    const fd = new FormData();
    fd.set("deal_id", dealId);
    startTransition(async () => {
      setError(null);
      const result = await softDeleteDeal(fd);
      if (!result.ok) setError(result.error);
      else router.push("/deals");
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" variant="outline" size="sm" onClick={handleDelete} disabled={isPending}>
        <Trash2 className="size-3.5" />
        {isPending ? "Deleting…" : "Delete deal"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
