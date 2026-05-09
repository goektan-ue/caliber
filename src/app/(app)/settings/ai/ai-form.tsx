"use client";

import { useState, useTransition } from "react";

import { setAnthropicKey, clearAnthropicKey } from "@/lib/actions/ai-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  orgId: string;
  hasKey: boolean;
}

export function AiSettingsForm({ orgId, hasKey }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSave(formData: FormData) {
    formData.set("org_id", orgId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await setAnthropicKey(formData);
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      } else {
        setStatus("saved");
      }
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
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      }
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold">AI</h2>
        <p className="text-muted-foreground text-sm">
          Caliber uses your Anthropic API key for assessments and chat. We never charge you for
          tokens — bring your own key, see your own bill.
        </p>
      </div>

      <form action={handleSave} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="anthropic_api_key">Anthropic API key</Label>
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
        {status === "saved" && <p className="text-sm text-green-600">Key saved.</p>}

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
    </div>
  );
}
