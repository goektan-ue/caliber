"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";

import { createCustomField, deleteCustomField } from "@/lib/actions/custom-fields";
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

interface FieldDef {
  id: string;
  entity_type: string;
  field_name: string;
  field_type: string;
  field_options: unknown;
  position: number;
}

const ENTITY_LABELS: Record<string, string> = {
  deal: "Deals",
  contact: "Contacts",
};

export function CustomFieldsView({ fields, orgId }: { fields: FieldDef[]; orgId: string }) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold">Custom fields</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Add org-specific fields to deals or contacts. Use this for things like &ldquo;Therapeutic
          area&rdquo; (biotech) or &ldquo;Tech stack&rdquo; (devtools) — anything that&apos;s unique
          to your firm and doesn&apos;t fit the standard fields.
        </p>
      </div>

      <NewFieldForm orgId={orgId} />

      {(["deal", "contact"] as const).map((entity) => {
        const entityFields = fields.filter((f) => f.entity_type === entity);
        return (
          <section key={entity} className="space-y-3">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              {ENTITY_LABELS[entity]}
            </h3>
            {entityFields.length === 0 ? (
              <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">
                No custom fields on {entity}s yet.
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {entityFields.map((f) => (
                  <FieldRow key={f.id} field={f} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function NewFieldForm({ orgId }: { orgId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [entityType, setEntityType] = useState("deal");
  const [fieldType, setFieldType] = useState("text");

  function handleSubmit(formData: FormData) {
    formData.set("org_id", orgId);
    formData.set("entity_type", entityType);
    formData.set("field_type", fieldType);
    startTransition(async () => {
      setError(null);
      const result = await createCustomField(formData);
      if (!result.ok) setError(result.error);
      else {
        const form = document.getElementById("new-field-form") as HTMLFormElement | null;
        form?.reset();
      }
    });
  }

  return (
    <form
      id="new-field-form"
      action={handleSubmit}
      className="bg-card space-y-3 rounded-lg border p-4"
    >
      <h3 className="text-sm font-semibold">Add a custom field</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-xs">On</Label>
          <Select value={entityType} onValueChange={setEntityType} disabled={isPending}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="deal">Deal</SelectItem>
              <SelectItem value="contact">Contact</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Name</Label>
          <Input name="field_name" placeholder="Therapeutic area" required disabled={isPending} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Type</Label>
          <Select value={fieldType} onValueChange={setFieldType} disabled={isPending}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="number">Number</SelectItem>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="boolean">Yes / No</SelectItem>
              <SelectItem value="select">Select (one of…)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {fieldType === "select" && (
        <div className="space-y-1">
          <Label className="text-xs">Options (comma-separated)</Label>
          <Input
            name="field_options_text"
            placeholder="Oncology, Cardiology, Neurology"
            disabled={isPending}
          />
        </div>
      )}
      {error && <p className="text-destructive text-xs">{error}</p>}
      <Button type="submit" disabled={isPending}>
        <Plus className="size-3.5" />
        {isPending ? "Adding…" : "Add field"}
      </Button>
    </form>
  );
}

function FieldRow({ field }: { field: FieldDef }) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete custom field "${field.field_name}"? Existing values will be lost.`))
      return;
    const fd = new FormData();
    fd.set("field_id", field.id);
    startTransition(async () => {
      await deleteCustomField(fd);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <div>
        <span className="font-medium">{field.field_name}</span>
        <span className="text-muted-foreground ml-2 text-xs tracking-wide uppercase">
          {field.field_type}
        </span>
      </div>
      <Button variant="ghost" size="sm" onClick={handleDelete} disabled={isPending}>
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );
}
