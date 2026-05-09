"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Pencil } from "lucide-react";

import { updateDealDetails } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils/date";

interface Props {
  dealId: string;
  name: string;
  description: string | null;
  website: string | null;
  country: string | null;
  createdAt: string;
}

export function DealDetailsCard({ dealId, name, description, website, country, createdAt }: Props) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("deal_id", dealId);
    startTransition(async () => {
      setError(null);
      const result = await updateDealDetails(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        setEditing(false);
      }
    });
  }

  if (editing) {
    return (
      <form action={handleSubmit} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Edit details
          </h2>
        </div>
        <div className="space-y-1">
          <Label htmlFor="name" className="text-xs">
            Name
          </Label>
          <Input id="name" name="name" defaultValue={name} required disabled={isPending} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="description" className="text-xs">
            Description
          </Label>
          <Textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={description ?? ""}
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="website" className="text-xs">
            Website
          </Label>
          <Input
            id="website"
            name="website"
            type="url"
            defaultValue={website ?? ""}
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="country" className="text-xs">
            Country
          </Label>
          <Input id="country" name="country" defaultValue={country ?? ""} disabled={isPending} />
        </div>
        {error && <p className="text-destructive text-xs">{error}</p>}
        <div className="flex gap-2">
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

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Details
        </h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-muted-foreground hover:text-foreground rounded p-1 transition"
          aria-label="Edit details"
        >
          <Pencil className="size-3.5" />
        </button>
      </div>
      <dl className="mt-3 space-y-3 text-sm">
        {website && (
          <DetailRow
            label="Website"
            value={
              <a
                href={website.startsWith("http") ? website : `https://${website}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground inline-flex items-center gap-1 break-all"
              >
                {website}
                <ExternalLink className="size-3" />
              </a>
            }
          />
        )}
        {country && <DetailRow label="Country" value={country} />}
        <DetailRow label="Created" value={formatDate(createdAt)} />
      </dl>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}
