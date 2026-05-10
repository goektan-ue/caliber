import { createAnthropicClient, DEFAULT_MODEL, getOrgAnthropicKey } from "@/lib/ai/anthropic";

interface EnrichResult {
  description: string | null;
  sector: string | null;
  country: string | null;
  suggestedTags: string[];
}

/**
 * Fetch a website, hand the text to Claude, and ask for a structured summary
 * suitable for prefilling a new deal form.
 */
export async function enrichFromWebsite(
  orgId: string,
  url: string,
): Promise<{ ok: true; data: EnrichResult } | { ok: false; error: string }> {
  const apiKey = await getOrgAnthropicKey(orgId);
  if (!apiKey) {
    return { ok: false, error: "AI auto-enrich needs an Anthropic key in Settings → AI." };
  }

  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;

  let html: string;
  try {
    const res = await fetch(normalizedUrl, {
      headers: { "User-Agent": "CaliberBot/1.0 (+https://caliber.app)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return { ok: false, error: `Site returned ${res.status}.` };
    }
    html = await res.text();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Could not fetch ${normalizedUrl}: ${msg}` };
  }

  // Strip HTML to plain text — naive but enough for landing pages.
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 8000);

  const client = createAnthropicClient(apiKey);

  try {
    const response = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 512,
      system:
        "You extract structured data from company websites. Return ONLY valid JSON, no prose.",
      messages: [
        {
          role: "user",
          content: `Extract data from this website. Return a single JSON object with keys: description (one-sentence company description), sector (e.g. Biotech, Devtools, Fintech), country (if mentioned), suggestedTags (array of 1-4 short topical tags like "AI/ML", "B2B", "MedTech").

If a field is unknown, use null. The tags should be lowercase and hyphenated where multi-word.

Website text:
${text}`,
        },
      ],
    });

    const raw = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { ok: false, error: "Model didn't return JSON." };

    const parsed = JSON.parse(jsonMatch[0]) as Partial<EnrichResult>;
    return {
      ok: true,
      data: {
        description: parsed.description ?? null,
        sector: parsed.sector ?? null,
        country: parsed.country ?? null,
        suggestedTags: Array.isArray(parsed.suggestedTags)
          ? parsed.suggestedTags.filter((t): t is string => typeof t === "string").slice(0, 6)
          : [],
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
}
