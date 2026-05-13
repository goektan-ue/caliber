/**
 * Score a deal against the firm's investment thesis using Claude.
 * Returns a 0..100 score plus a 1-2 sentence rationale.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { createAnthropicClient, DEFAULT_MODEL, getOrgAnthropicKey } from "@/lib/ai/anthropic";

interface ScoreResult {
  score: number;
  explanation: string;
}

const SYSTEM = `You score investment opportunities against a VC firm's written
thesis. Output STRICT JSON: {"score": <int 0..100>, "explanation": "<one or two
sentences, plain prose, no markdown>"}. The score reflects how well the deal
matches the thesis on dimensions like sector, stage, geography, business model,
and technical depth. 0 = no overlap, 50 = some thesis fit but with major
mismatches, 80+ = strong fit, 95+ = textbook-thesis match.`;

function buildUserPrompt(thesis: string, deal: DealLite): string {
  const lines = [
    `Firm thesis:`,
    thesis,
    ``,
    `Deal: ${deal.name}`,
    deal.description ? `Description: ${deal.description}` : "",
    deal.sector ? `Sector: ${deal.sector}` : "",
    deal.round ? `Round: ${deal.round}` : "",
    deal.country ? `Country: ${deal.country}` : "",
    deal.deal_size_usd ? `Round size: $${(deal.deal_size_usd / 1_000_000).toFixed(1)}M` : "",
    ``,
    `Return JSON only.`,
  ].filter(Boolean);
  return lines.join("\n");
}

interface DealLite {
  name: string;
  description: string | null;
  sector: string | null;
  round: string | null;
  country: string | null;
  deal_size_usd: number | null;
}

export async function scoreDealAgainstThesis(
  orgId: string,
  dealId: string,
): Promise<ScoreResult | null> {
  const supabase = createAdminClient();

  const [{ data: org }, { data: deal }] = await Promise.all([
    supabase.from("orgs").select("thesis").eq("id", orgId).maybeSingle(),
    supabase
      .from("deals")
      .select("name, description, sector, round, country, deal_size_usd")
      .eq("id", dealId)
      .maybeSingle<DealLite>(),
  ]);
  if (!org?.thesis || !deal) return null;

  const apiKey = await getOrgAnthropicKey(orgId);
  if (!apiKey) return null;

  const client = createAnthropicClient(apiKey);
  const response = await client.messages.create({
    model: DEFAULT_MODEL,
    max_tokens: 300,
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: buildUserPrompt(org.thesis, deal) }],
  });

  // Pull plain text from the first text block.
  let raw = "";
  for (const block of response.content) {
    if (block.type === "text") raw += block.text;
  }
  raw = raw.trim();

  // Be defensive: model may wrap JSON in fences.
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as ScoreResult;
    const score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return { score, explanation: String(parsed.explanation ?? "").slice(0, 1000) };
  } catch {
    return null;
  }
}

export async function persistThesisFit(dealId: string, result: ScoreResult): Promise<void> {
  const supabase = createAdminClient();
  await supabase
    .from("deals")
    .update({
      thesis_fit_score: result.score,
      thesis_fit_explanation: result.explanation,
      thesis_scored_at: new Date().toISOString(),
    })
    .eq("id", dealId);
}
