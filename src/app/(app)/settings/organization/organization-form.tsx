"use client";

import { useState, useTransition } from "react";

import { updateOrg } from "@/lib/actions/org";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  orgId: string;
  name: string;
  description: string | null;
  thesis: string | null;
  canEdit: boolean;
}

export function OrganizationForm({ orgId, name, description, thesis, canEdit }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("org_id", orgId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await updateOrg(formData);
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      } else {
        setStatus("saved");
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Organization</h2>
        <p className="text-muted-foreground text-sm">
          Edit the firm details. The thesis here is fed to the AI for every assessment.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Firm name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={name}
          required
          disabled={!canEdit || isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">What does your firm do?</Label>
        <Textarea
          id="description"
          name="description"
          rows={2}
          defaultValue={description ?? ""}
          disabled={!canEdit || isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="thesis">Investment thesis</Label>
        <Textarea
          id="thesis"
          name="thesis"
          rows={6}
          defaultValue={thesis ?? ""}
          disabled={!canEdit || isPending}
        />
        <p className="text-muted-foreground text-xs">
          Used as system context for every AI assessment. Be specific.
        </p>
      </div>

      {!canEdit && (
        <p className="text-muted-foreground text-sm">Only admins can edit organization details.</p>
      )}
      {error && <p className="text-destructive text-sm">{error}</p>}
      {status === "saved" && <p className="text-sm text-green-600">Saved.</p>}

      {canEdit && (
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
