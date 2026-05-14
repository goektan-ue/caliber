"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import {
  importContacts,
  importDeals,
  previewSpreadsheet,
  type ImportSummary,
  type PreviewResult,
} from "@/lib/actions/import";
import { cn } from "@/lib/utils";

interface Member {
  userId: string;
  email: string;
  displayName: string | null;
}

interface Props {
  members: Member[];
}

const DEAL_FIELDS = [
  { key: "name", label: "Deal name", required: true },
  { key: "description", label: "Description" },
  { key: "stage", label: "Stage" },
  { key: "priority", label: "Priority" },
  { key: "country", label: "Country" },
  { key: "website", label: "Website" },
  { key: "sector", label: "Sector" },
  { key: "round", label: "Round" },
  { key: "deal_size_usd", label: "Deal size (USD)" },
  { key: "source_type", label: "Source type" },
  { key: "source_notes", label: "Source notes" },
  { key: "owner_email", label: "Owner" },
] as const;

const CONTACT_FIELDS = [
  { key: "name", label: "Name", required: true },
  { key: "email", label: "Email" },
  { key: "title", label: "Title" },
  { key: "linkedin_url", label: "LinkedIn URL" },
  { key: "role", label: "Role" },
  { key: "country", label: "Country" },
] as const;

export function ImportWizard({ members }: Props) {
  const [kind, setKind] = useState<"deals" | "contacts">("deals");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [allRows, setAllRows] = useState<Array<Record<string, string>>>([]);
  const [fieldMap, setFieldMap] = useState<Record<string, string>>({});
  const [stageMap, setStageMap] = useState<Record<string, string>>({});
  const [ownerMap, setOwnerMap] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handlePreview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setSummary(null);

    const fd = new FormData();
    fd.set("file", file);

    startTransition(async () => {
      const result = await previewSpreadsheet(fd, kind);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPreview(result.data);
      setFieldMap(result.data.guess);

      // Parse the file client-side too so we don't re-upload on confirm.
      // We use the same xlsx parser via a small client-side helper.
      const { parseClientSide } = await import("./parse-client");
      const rows = await parseClientSide(file);
      setAllRows(rows);
    });
  }

  function handleImport() {
    if (!preview) return;
    setError(null);
    startTransition(async () => {
      const payload = { fieldMap, stageMap, ownerMap, rows: allRows };
      const result = kind === "deals" ? await importDeals(payload) : await importContacts(payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSummary(result.data);
    });
  }

  function reset() {
    setFile(null);
    setPreview(null);
    setAllRows([]);
    setFieldMap({});
    setStageMap({});
    setOwnerMap({});
    setSummary(null);
    setError(null);
  }

  const fields = kind === "deals" ? DEAL_FIELDS : CONTACT_FIELDS;

  return (
    <div className="space-y-8">
      <div className="bg-muted flex w-fit rounded-md p-0.5">
        <button
          type="button"
          onClick={() => {
            setKind("deals");
            reset();
          }}
          className={cn(
            "rounded px-3 py-1.5 text-sm font-medium transition-colors",
            kind === "deals"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Deals
        </button>
        <button
          type="button"
          onClick={() => {
            setKind("contacts");
            reset();
          }}
          className={cn(
            "rounded px-3 py-1.5 text-sm font-medium transition-colors",
            kind === "contacts"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Contacts
        </button>
      </div>

      {!preview && !summary && (
        <form onSubmit={handlePreview} className="space-y-4">
          <div className="rounded-lg border border-dashed p-8">
            <label className="flex cursor-pointer flex-col items-center gap-3 text-center">
              <Upload className="text-muted-foreground size-6" />
              <span className="text-sm font-medium">
                {file ? file.name : "Drop a spreadsheet here or click to browse"}
              </span>
              <span className="text-muted-foreground text-xs">
                .xlsx, .xls, .csv — first sheet, first row as headers
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <Button type="submit" disabled={!file || isPending}>
            {isPending ? "Reading…" : "Preview"}
          </Button>
          {error && <p className="text-destructive text-sm">{error}</p>}
        </form>
      )}

      {preview && !summary && (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Preview · {preview.totalRows.toLocaleString()} rows detected
            </h2>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-muted/40">
                  <tr>
                    {preview.headers.map((h) => (
                      <th
                        key={h}
                        className="text-muted-foreground px-3 py-2 text-left font-medium tracking-wider uppercase"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {preview.previewRows.map((row, i) => (
                    <tr key={i}>
                      {preview.headers.map((h) => (
                        <td key={h} className="max-w-[200px] truncate px-3 py-2" title={row[h]}>
                          {row[h]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Map columns to Caliber fields</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium">
                    {f.label}
                    {"required" in f && f.required && <span className="text-destructive">*</span>}
                  </label>
                  <Select
                    value={fieldMap[f.key] ?? "__none__"}
                    onValueChange={(v) =>
                      setFieldMap((prev) => {
                        const next = { ...prev };
                        if (v === "__none__") delete next[f.key];
                        else next[f.key] = v;
                        return next;
                      })
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="— ignore —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— ignore —</SelectItem>
                      {preview.headers.map((h) => (
                        <SelectItem key={h} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </section>

          {kind === "deals" && preview.uniqueStages.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold">Stage values</h2>
              <p className="text-muted-foreground text-xs">
                Map each stage value from your spreadsheet to a Caliber stage. Unmapped values
                default to <strong>Lead</strong>.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {preview.uniqueStages.map((raw) => (
                  <div key={raw} className="flex items-center gap-2">
                    <span className="bg-muted flex-1 truncate rounded px-2 py-1 font-mono text-xs">
                      {raw}
                    </span>
                    <span className="text-muted-foreground text-xs">→</span>
                    <Select
                      value={stageMap[raw] ?? "__auto__"}
                      onValueChange={(v) =>
                        setStageMap((prev) => {
                          const next = { ...prev };
                          if (v === "__auto__") delete next[raw];
                          else next[raw] = v;
                          return next;
                        })
                      }
                    >
                      <SelectTrigger className="h-7 w-44 text-xs">
                        <SelectValue placeholder="auto-detect" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__auto__">auto-detect</SelectItem>
                        {STAGES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {STAGE_LABEL[s.value as Stage]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </section>
          )}

          {kind === "deals" && preview.uniqueOwners.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold">Owner values</h2>
              <p className="text-muted-foreground text-xs">
                Map each owner value (e.g. initials like &quot;AB&quot;) to an existing Caliber
                user. Unmapped owners become unassigned.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {preview.uniqueOwners.map((raw) => (
                  <div key={raw} className="flex items-center gap-2">
                    <span className="bg-muted flex-1 truncate rounded px-2 py-1 font-mono text-xs">
                      {raw}
                    </span>
                    <span className="text-muted-foreground text-xs">→</span>
                    <Select
                      value={ownerMap[raw] ?? "__unassigned__"}
                      onValueChange={(v) =>
                        setOwnerMap((prev) => {
                          const next = { ...prev };
                          if (v === "__unassigned__") delete next[raw];
                          else next[raw] = v;
                          return next;
                        })
                      }
                    >
                      <SelectTrigger className="h-7 w-44 text-xs">
                        <SelectValue placeholder="unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__unassigned__">unassigned</SelectItem>
                        {members.map((m) => (
                          <SelectItem key={m.userId} value={m.userId}>
                            {m.displayName ?? m.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex items-center gap-3">
            <Button onClick={handleImport} disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Importing…
                </>
              ) : (
                `Import ${preview.totalRows.toLocaleString()} ${kind}`
              )}
            </Button>
            <Button type="button" variant="ghost" onClick={reset}>
              Start over
            </Button>
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
        </div>
      )}

      {summary && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">Import complete</p>
              <p className="text-muted-foreground">
                {summary.inserted.toLocaleString()} {kind} created,{" "}
                {summary.skipped.toLocaleString()} skipped as duplicates,{" "}
                {summary.errors.length.toLocaleString()} errors.
              </p>
            </div>
          </div>

          {summary.errors.length > 0 && (
            <details className="rounded-lg border p-4 text-sm">
              <summary className="flex cursor-pointer items-center gap-2 font-medium">
                <AlertCircle className="text-destructive size-4" />
                {summary.errors.length} errors
              </summary>
              <ul className="text-muted-foreground mt-3 space-y-1 text-xs">
                {summary.errors.slice(0, 50).map((e, i) => (
                  <li key={i}>
                    Row {e.row}: {e.reason}
                  </li>
                ))}
                {summary.errors.length > 50 && (
                  <li className="italic">…and {summary.errors.length - 50} more</li>
                )}
              </ul>
            </details>
          )}

          <Button onClick={reset}>Import another file</Button>
        </div>
      )}
    </div>
  );
}
