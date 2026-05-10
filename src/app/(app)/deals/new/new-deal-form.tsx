"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

import { createDeal, enrichDealFromWebsite } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export function NewDealForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isEnriching, startEnrich] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Controlled fields so we can prefill from AI enrichment.
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [country, setCountry] = useState("");
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);

  function handleSubmit(formData: FormData) {
    formData.set("name", name);
    formData.set("description", description);
    formData.set("website", website);
    formData.set("country", country);
    startTransition(async () => {
      setError(null);
      const result = await createDeal(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.push(`/deals/${result.data.dealId}`);
      }
    });
  }

  function handleEnrich() {
    if (!website.trim()) {
      setError("Add a website URL first.");
      return;
    }
    const fd = new FormData();
    fd.set("website", website);
    startEnrich(async () => {
      setError(null);
      const result = await enrichDealFromWebsite(fd);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const { description: aiDesc, country: aiCountry, suggestedTags: aiTags } = result.data;
      if (aiDesc && !description) setDescription(aiDesc);
      if (aiCountry && !country) setCountry(aiCountry);
      if (aiTags) setSuggestedTags(aiTags);
    });
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Deal name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Acme Robotics"
          required
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <div className="flex gap-2">
          <Input
            id="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            type="url"
            placeholder="https://acme.example.com"
            disabled={isPending || isEnriching}
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleEnrich}
            disabled={isPending || isEnriching || !website.trim()}
          >
            <Sparkles className="size-3.5" />
            {isEnriching ? "Enriching…" : "Auto-fill"}
          </Button>
        </div>
        <p className="text-muted-foreground text-xs">
          Auto-fill scrapes the homepage and uses AI to prefill description, sector, country. Needs
          an Anthropic key in Settings → AI.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Industrial automation platform for SME warehouses."
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="country">Country</Label>
        <Input
          id="country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="Germany"
          disabled={isPending}
        />
      </div>

      {suggestedTags.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs">Suggested tags (add later from deal page)</Label>
          <div className="flex flex-wrap gap-1.5">
            {suggestedTags.map((t) => (
              <Badge key={t} variant="muted">
                {t}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating…" : "Create deal"}
        </Button>
      </div>
    </form>
  );
}
