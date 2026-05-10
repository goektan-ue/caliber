"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";

import { createFund, deleteFund } from "@/lib/actions/funds";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Fund {
  id: string;
  name: string;
  created_at: string;
}

export function FundsView({ funds, canManage }: { funds: Fund[]; canManage: boolean }) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold">Funds</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Optional sub-categorization — useful when your firm runs multiple vehicles (Fund I, Fund
          II, VentureLab, etc.). Deals can be tagged with a fund later.
        </p>
      </div>

      {canManage && <NewFundForm />}

      {funds.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
          No funds yet.
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {funds.map((f) => (
            <FundRow key={f.id} fund={f} canManage={canManage} />
          ))}
        </div>
      )}
    </div>
  );
}

function NewFundForm() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setError(null);
      const result = await createFund(formData);
      if (!result.ok) setError(result.error);
      else {
        const form = document.getElementById("new-fund-form") as HTMLFormElement | null;
        form?.reset();
      }
    });
  }

  return (
    <form
      id="new-fund-form"
      action={handleSubmit}
      className="bg-card flex items-end gap-3 rounded-lg border p-4"
    >
      <div className="flex-1 space-y-1">
        <Label htmlFor="new-fund-name">Add a fund</Label>
        <Input id="new-fund-name" name="name" placeholder="Fund II" required disabled={isPending} />
        {error && <p className="text-destructive text-xs">{error}</p>}
      </div>
      <Button type="submit" disabled={isPending}>
        <Plus className="size-4" />
        {isPending ? "Adding…" : "Add"}
      </Button>
    </form>
  );
}

function FundRow({ fund, canManage }: { fund: Fund; canManage: boolean }) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete fund "${fund.name}"?`)) return;
    const fd = new FormData();
    fd.set("fund_id", fund.id);
    startTransition(async () => {
      await deleteFund(fd);
    });
  }

  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-sm font-medium">{fund.name}</span>
      {canManage && (
        <Button type="button" variant="ghost" size="sm" onClick={handleDelete} disabled={isPending}>
          <Trash2 className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
