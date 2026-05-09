"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createOrg } from "@/lib/actions/org";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setName(e.target.value);
    if (!slugTouched) {
      setSlug(slugify(e.target.value));
    }
  }

  function handleSubmit(formData: FormData) {
    // Make sure the auto-generated slug ships if the user never touched the field.
    if (!formData.get("slug")) formData.set("slug", slug);

    startTransition(async () => {
      setError(null);
      const result = await createOrg(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.push("/dashboard");
      }
    });
  }

  return (
    <div className="container mx-auto max-w-2xl px-6 py-12">
      <div className="mb-10 space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Set up your firm</h1>
        <p className="text-muted-foreground">
          Caliber needs a few facts about your firm so the AI can write assessments that match your
          thesis. Everything here is editable later.
        </p>
      </div>

      <form action={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name">Firm name</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={handleNameChange}
            placeholder="Apollo Health Ventures"
            required
            disabled={isPending}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <Input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugTouched(true);
            }}
            placeholder="apollo-health-ventures"
            pattern="[a-z0-9-]+"
            required
            disabled={isPending}
          />
          <p className="text-muted-foreground text-xs">
            Lowercase letters, numbers, and dashes. Used in your inbound email address (e.g.{" "}
            <code>{slug || "apollo-health-ventures"}-x9k@inbox.caliber</code>).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">What does your firm do?</Label>
          <Textarea
            id="description"
            name="description"
            rows={2}
            placeholder="Health-tech and longevity venture capital, seed to Series A."
            disabled={isPending}
          />
          <p className="text-muted-foreground text-xs">
            One or two sentences. Helps the AI write assessments in your voice.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="thesis">Investment thesis</Label>
          <Textarea
            id="thesis"
            name="thesis"
            rows={5}
            placeholder="We back companies that extend healthspan through novel therapeutics, diagnostics, or digital interventions. Strong scientific founders, clinically validated mechanisms, clear path to revenue."
            disabled={isPending}
          />
          <p className="text-muted-foreground text-xs">
            Be specific. The AI compares each new deal directly against this text.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="display_name">Your name</Label>
          <Input
            id="display_name"
            name="display_name"
            placeholder="Jane Founder"
            disabled={isPending}
          />
          <p className="text-muted-foreground text-xs">
            How you'll show up in deal comments and assignments.
          </p>
        </div>

        {error && <p className="text-destructive text-sm">{error}</p>}

        <Button type="submit" disabled={isPending} size="lg">
          {isPending ? "Creating…" : "Create org"}
        </Button>
      </form>
    </div>
  );
}
