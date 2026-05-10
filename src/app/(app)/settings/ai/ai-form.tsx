"use client";

import { useState, useTransition } from "react";

import { setAnthropicKey, clearAnthropicKey, updateAiToggles } from "@/lib/actions/ai-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface Props {
  orgId: string;
  hasKey: boolean;
  aiAutoAssess: boolean;
  aiAutoTag: boolean;
  aiAutoEnrich: boolean;
}

export function AiSettingsForm({ orgId, hasKey, aiAutoAssess, aiAutoTag, aiAutoEnrich }: Props) {
  return (
    <div className="space-y-12">
      <ApiKeySection orgId={orgId} hasKey={hasKey} />
      <FeatureTogglesSection
        orgId={orgId}
        aiAutoAssess={aiAutoAssess}
        aiAutoTag={aiAutoTag}
        aiAutoEnrich={aiAutoEnrich}
      />
    </div>
  );
}

function ApiKeySection({ orgId, hasKey }: { orgId: string; hasKey: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSave(formData: FormData) {
    formData.set("org_id", orgId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await setAnthropicKey(formData);
      if (!result.ok) setError(result.error);
      else setStatus("saved");
    });
  }

  function handleClear() {
    if (
      !confirm("Remove the Anthropic key? AI features will stop working until you set a new one.")
    )
      return;
    const formData = new FormData();
    formData.set("org_id", orgId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await clearAnthropicKey(formData);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <section>
      <h2 className="text-lg font-semibold">Anthropic API key</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        Bring your own key. We never charge for tokens — you see your own bill.
      </p>

      <form action={handleSave} className="mt-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="anthropic_api_key">API key</Label>
          <Input
            id="anthropic_api_key"
            name="anthropic_api_key"
            type="password"
            placeholder={hasKey ? "•••••••• (set — paste a new key to replace)" : "sk-ant-…"}
            disabled={isPending}
          />
          <p className="text-muted-foreground text-xs">
            Get one at{" "}
            <a
              href="https://console.anthropic.com/settings/keys"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline-offset-4 hover:underline"
            >
              console.anthropic.com
            </a>
            . Stored server-side, never sent to your browser.
          </p>
        </div>
        {error && <p className="text-destructive text-sm">{error}</p>}
        {status === "saved" && <p className="text-sm text-emerald-600">Key saved.</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : hasKey ? "Replace key" : "Save key"}
          </Button>
          {hasKey && (
            <Button type="button" variant="outline" onClick={handleClear} disabled={isPending}>
              Remove key
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

function FeatureTogglesSection({
  orgId,
  aiAutoAssess,
  aiAutoTag,
  aiAutoEnrich,
}: {
  orgId: string;
  aiAutoAssess: boolean;
  aiAutoTag: boolean;
  aiAutoEnrich: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const [autoAssess, setAutoAssess] = useState(aiAutoAssess);
  const [autoTag, setAutoTag] = useState(aiAutoTag);
  const [autoEnrich, setAutoEnrich] = useState(aiAutoEnrich);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("org_id", orgId);
    if (autoAssess) fd.set("ai_auto_assess", "on");
    if (autoTag) fd.set("ai_auto_tag", "on");
    if (autoEnrich) fd.set("ai_auto_enrich", "on");
    startTransition(async () => {
      setStatus("idle");
      const result = await updateAiToggles(fd);
      if (result.ok) setStatus("saved");
    });
  }

  return (
    <section>
      <h2 className="text-lg font-semibold">AI features</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        Pick which AI features run automatically. All require an Anthropic key.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <ToggleRow
          checked={autoAssess}
          onChange={setAutoAssess}
          title="Auto-assess inbound deals"
          description="Generate a two-paragraph assessment as soon as an email forwards a new deal in."
          disabled={isPending}
        />
        <ToggleRow
          checked={autoTag}
          onChange={setAutoTag}
          title="Auto-suggest tags"
          description="When a deal is created, suggest 1-3 topical tags from the description and deck."
          disabled={isPending}
        />
        <ToggleRow
          checked={autoEnrich}
          onChange={setAutoEnrich}
          title="Auto-enrich from website"
          description="When a website URL is set, fetch and prefill description, sector, country."
          disabled={isPending}
        />
        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : "Save preferences"}
          </Button>
          {status === "saved" && <span className="text-sm text-emerald-600">Saved.</span>}
        </div>
      </form>
    </section>
  );
}

function ToggleRow({
  checked,
  onChange,
  title,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (b: boolean) => void;
  title: string;
  description: string;
  disabled?: boolean;
}) {
  return (
    <label className="bg-card flex items-start gap-3 rounded-lg border p-4">
      <Checkbox
        checked={checked}
        onCheckedChange={(v) => onChange(Boolean(v))}
        disabled={disabled}
        className="mt-0.5"
      />
      <div className="flex-1">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-muted-foreground mt-0.5 text-xs">{description}</div>
      </div>
    </label>
  );
}
