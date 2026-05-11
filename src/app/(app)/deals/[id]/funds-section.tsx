"use client";

import { useState, useTransition } from "react";
import { Check, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setDealFunds } from "@/lib/actions/deals";

interface Fund {
  id: string;
  name: string;
}

interface Props {
  dealId: string;
  selectedFunds: Fund[];
  availableFunds: Fund[];
}

export function FundsSection({ dealId, selectedFunds, availableFunds }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(selectedFunds.map((f) => f.id)));
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle(fundId: string) {
    const next = new Set(selected);
    if (next.has(fundId)) next.delete(fundId);
    else next.add(fundId);
    setSelected(next);

    startTransition(async () => {
      setError(null);
      const fd = new FormData();
      fd.set("deal_id", dealId);
      fd.set("fund_ids", Array.from(next).join(","));
      const result = await setDealFunds(fd);
      if (!result.ok) {
        setError(result.error);
        // Revert on failure
        setSelected(new Set(selectedFunds.map((f) => f.id)));
      }
    });
  }

  if (availableFunds.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        No funds defined yet.{" "}
        <a href="/settings/funds" className="hover:text-foreground underline">
          Create one in settings →
        </a>
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {availableFunds.map((fund) => {
          const isSelected = selected.has(fund.id);
          return (
            <Button
              key={fund.id}
              type="button"
              variant={isSelected ? "default" : "outline"}
              size="sm"
              onClick={() => toggle(fund.id)}
              disabled={isPending}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              {isSelected && <Check className="size-3" />}
              {!isSelected && <Wallet className="size-3" />}
              {fund.name}
            </Button>
          );
        })}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
