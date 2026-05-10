"use client";

import { useState, useTransition } from "react";
import { Mail, Webhook } from "lucide-react";

import { setSlackWebhook } from "@/lib/actions/ai-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  orgId: string;
  slackWebhookUrl: string | null;
  inboundAddress: string | null;
}

export function IntegrationsForm({ orgId, slackWebhookUrl, inboundAddress }: Props) {
  return (
    <div className="space-y-12">
      <SlackSection orgId={orgId} initialUrl={slackWebhookUrl} />
      <EmailSection inboundAddress={inboundAddress} />
    </div>
  );
}

function SlackSection({ orgId, initialUrl }: { orgId: string; initialUrl: string | null }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("org_id", orgId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await setSlackWebhook(formData);
      if (!result.ok) setError(result.error);
      else setStatus("saved");
    });
  }

  return (
    <section>
      <div className="flex items-center gap-2">
        <Webhook className="size-5" />
        <h2 className="text-lg font-semibold">Slack</h2>
      </div>
      <p className="text-muted-foreground mt-1 text-sm">
        Pipe new-deal notifications and AI assessments into a Slack channel via an Incoming Webhook.
        Set one up at{" "}
        <a
          href="https://api.slack.com/apps"
          target="_blank"
          rel="noreferrer"
          className="text-foreground underline-offset-4 hover:underline"
        >
          api.slack.com/apps
        </a>{" "}
        and paste the URL here.
      </p>

      <form action={handleSubmit} className="mt-4 space-y-3">
        <Label htmlFor="slack_webhook_url">Webhook URL</Label>
        <Input
          id="slack_webhook_url"
          name="slack_webhook_url"
          type="url"
          placeholder="https://hooks.slack.com/services/T…/B…/…"
          defaultValue={initialUrl ?? ""}
          disabled={isPending}
        />
        {error && <p className="text-destructive text-sm">{error}</p>}
        {status === "saved" && <p className="text-sm text-emerald-600">Saved.</p>}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </form>
    </section>
  );
}

function EmailSection({ inboundAddress }: { inboundAddress: string | null }) {
  return (
    <section>
      <div className="flex items-center gap-2">
        <Mail className="size-5" />
        <h2 className="text-lg font-semibold">Inbound email</h2>
      </div>
      <p className="text-muted-foreground mt-1 text-sm">
        Forward (or CC) any pitch email to this address — Caliber creates a deal with the email,
        attachments, and an AI assessment.
      </p>
      {inboundAddress ? (
        <code className="bg-muted mt-4 block rounded-md p-3 font-mono text-sm break-all">
          {inboundAddress}
        </code>
      ) : (
        <p className="text-muted-foreground mt-4 text-sm italic">
          No inbound address provisioned. Run the latest migration to set one up.
        </p>
      )}
    </section>
  );
}
