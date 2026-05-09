import Anthropic from "@anthropic-ai/sdk";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Default model. Claude Sonnet hits the right sweet spot of cost and quality
 * for assessments — bumping to Opus is overkill for two paragraphs.
 */
export const DEFAULT_MODEL = "claude-sonnet-4-5-20250929";

/**
 * Pull the org's BYOK Anthropic key from org_settings.
 * Returns null if the org hasn't set one — callers should skip AI work in
 * that case rather than fail loudly.
 */
export async function getOrgAnthropicKey(orgId: string): Promise<string | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("org_settings")
    .select("anthropic_api_key_encrypted")
    .eq("org_id", orgId)
    .maybeSingle();
  return (data?.anthropic_api_key_encrypted as string | null) ?? null;
}

export function createAnthropicClient(apiKey: string) {
  return new Anthropic({ apiKey });
}

/**
 * Rough cost estimate based on Sonnet 4.5 list pricing.
 * Updated whenever Anthropic adjusts pricing. The figures here are
 * approximate — accurate enough for a per-call display in the UI.
 */
const PRICING_USD_PER_MILLION = {
  input: 3,
  output: 15,
};

export function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  return (
    (inputTokens / 1_000_000) * PRICING_USD_PER_MILLION.input +
    (outputTokens / 1_000_000) * PRICING_USD_PER_MILLION.output
  );
}
