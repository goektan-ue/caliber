import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    title: "Profile",
    description: "Your display name, password, and authentication methods.",
  },
  {
    title: "Organization",
    description: "Firm name, description, and investment thesis used as AI context.",
  },
  {
    title: "Members",
    description: "Invite teammates by email; manage admin / member roles.",
  },
  {
    title: "Funds",
    description: "Sub-categorize deals across multiple funds (Fund I, Fund II…).",
  },
  {
    title: "Custom fields",
    description: "Add org-specific fields to deals or contacts.",
  },
  {
    title: "AI",
    description:
      "Bring your own Anthropic key. Toggle auto-assess, auto-tag, auto-enrich features.",
  },
  {
    title: "Integrations",
    description: "Inbound email address, Slack webhook for notifications.",
  },
  {
    title: "Audit log",
    description: "Last 200 actions performed in your org for compliance.",
  },
];

export default function DemoSettingsPage() {
  return (
    <div className="container mx-auto max-w-3xl px-8 py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Settings are disabled in demo mode. Here&apos;s what&apos;s available in the real app:
        </p>
      </header>

      <div className="mt-8 space-y-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-card flex items-start gap-3 rounded-lg border p-4">
            <Lock className="text-muted-foreground/60 mt-0.5 size-4 shrink-0" />
            <div>
              <div className="text-sm font-semibold">{f.title}</div>
              <p className="text-muted-foreground mt-1 text-sm">{f.description}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-foreground text-background mt-10 rounded-lg p-6">
        <h2 className="text-lg font-semibold">Ready to use Caliber for real?</h2>
        <p className="mt-2 text-sm opacity-80">
          Sign up free, create your firm, and forward your first pitch — under five minutes.
        </p>
        <Button variant="outline" asChild className="bg-background text-foreground mt-4">
          <Link href="/sign-up">
            Create your account
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
