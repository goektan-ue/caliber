"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";

import { updateDealSupportingInfo } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NDA_STATUSES } from "@/lib/constants/deal-fields";

interface Props {
  dealId: string;
  sector: string | null;
  round: string | null;
  dealSizeUsd: number | null;
  ndaStatus: string | null;
}

const NONE = "__none__";

export function SupportingInfoCard({ dealId, sector, round, dealSizeUsd, ndaStatus }: Props) {
  const [editing, setEditing] = useState(false);
  const [ndaValue, setNdaValue] = useState<string>(ndaStatus ?? NONE);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("deal_id", dealId);
    formData.set("nda_status", ndaValue === NONE ? "" : ndaValue);
    startTransition(async () => {
      setError(null);
      const result = await updateDealSupportingInfo(formData);
      if (!result.ok) setError(result.error);
      else setEditing(false);
    });
  }

  const ndaLabel = NDA_STATUSES.find((n) => n.value === ndaStatus)?.label;

  if (editing) {
    return (
      <form action={handleSubmit} className="space-y-3">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Edit supporting info
        </h2>
        <FieldGroup label="Sector">
          <Input
            name="sector"
            defaultValue={sector ?? ""}
            placeholder="e.g. Biotech, Devtools"
            disabled={isPending}
          />
        </FieldGroup>
        <FieldGroup label="Round">
          <Input
            name="round"
            defaultValue={round ?? ""}
            placeholder="e.g. Seed, Series A"
            disabled={isPending}
          />
        </FieldGroup>
        <FieldGroup label="Deal size (USD)">
          <Input
            name="deal_size_usd"
            type="number"
            step="0.01"
            min="0"
            defaultValue={dealSizeUsd?.toString() ?? ""}
            placeholder="e.g. 4000000"
            disabled={isPending}
          />
        </FieldGroup>
        <FieldGroup label="NDA">
          <Select value={ndaValue} onValueChange={setNdaValue} disabled={isPending}>
            <SelectTrigger>
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>—</SelectItem>
              {NDA_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldGroup>
        {error && <p className="text-destructive text-xs">{error}</p>}
        <div className="flex gap-2 pt-1">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Saving…" : "Save"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditing(false);
              setNdaValue(ndaStatus ?? NONE);
            }}
            disabled={isPending}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  const hasContent = sector || round || dealSizeUsd !== null || ndaStatus;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Supporting info
        </h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-muted-foreground hover:text-foreground rounded p-1 transition"
          aria-label="Edit supporting info"
        >
          <Pencil className="size-3.5" />
        </button>
      </div>
      {hasContent ? (
        <dl className="mt-3 space-y-3 text-sm">
          {sector && <Row label="Sector" value={sector} />}
          {round && <Row label="Round" value={round} />}
          {dealSizeUsd !== null && <Row label="Deal size" value={formatUsd(dealSizeUsd)} />}
          {ndaLabel && <Row label="NDA" value={ndaLabel} />}
        </dl>
      ) : (
        <p className="text-muted-foreground mt-3 text-xs italic">Not set yet.</p>
      )}
    </div>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function formatUsd(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}k`;
  return `$${amount.toLocaleString()}`;
}
