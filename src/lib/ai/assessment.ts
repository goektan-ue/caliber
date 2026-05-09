import {
  createAnthropicClient,
  DEFAULT_MODEL,
  estimateCostUsd,
  getOrgAnthropicKey,
} from "@/lib/ai/anthropic";
import { createAdminClient } from "@/lib/supabase/admin";

interface RunAssessmentArgs {
  orgId: string;
  dealId: string;
  emailBody: string;
  pdfAttachments: Array<{ filename: string; base64: string }>;
}

const SYSTEM_PROMPT_TEMPLATE = (description: string | null, thesis: string | null) => `\
You are a junior analyst at a venture capital firm reviewing inbound deals.

Firm description: ${description || "Not provided."}
Investment thesis: ${thesis || "Not provided."}

Write a concise TWO-paragraph assessment of this deal:
- Paragraph 1 — what the company does, the science / technology, and any traction signals.
- Paragraph 2 — fit with the firm's thesis, the major risks, and a clear recommendation: Pass, Hold, or Take a meeting.

Be direct. Skip pleasantries, headings, and bullet lists. Roughly 120–180 words total.`;

/**
 * Run an AI assessment against a deal and post the result as a comment.
 * Logs to ai_runs whether it succeeded or failed.
 *
 * Designed to run in the background (after the webhook responds) so a slow
 * Anthropic call never blocks deal creation.
 */
export async function runAssessment({
  orgId,
  dealId,
  emailBody,
  pdfAttachments,
}: RunAssessmentArgs): Promise<{ ok: boolean; error?: string }> {
  const supabase = createAdminClient();

  const apiKey = await getOrgAnthropicKey(orgId);
  if (!apiKey) {
    await supabase.from("ai_runs").insert({
      org_id: orgId,
      deal_id: dealId,
      kind: "assessment",
      error: "no_api_key",
    });
    return { ok: false, error: "no_api_key" };
  }

  // Org thesis for the system prompt.
  const { data: org } = await supabase
    .from("orgs")
    .select("description, thesis")
    .eq("id", orgId)
    .maybeSingle();

  const client = createAnthropicClient(apiKey);

  try {
    const response = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 1024,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT_TEMPLATE(org?.description ?? null, org?.thesis ?? null),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                pdfAttachments.length > 0
                  ? `An inbound deal arrived. Email body below; pitch deck(s) attached.\n\nEmail:\n${emailBody}`
                  : `An inbound deal arrived. Email body below — no deck attached, judge based on what's there.\n\nEmail:\n${emailBody}`,
            },
            ...pdfAttachments.map((a) => ({
              type: "document" as const,
              source: {
                type: "base64" as const,
                media_type: "application/pdf" as const,
                data: a.base64,
              },
            })),
          ],
        },
      ],
    });

    const assessment = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("\n")
      .trim();

    if (!assessment) {
      throw new Error("Empty assessment from model.");
    }

    // Post as comment.
    await supabase.from("comments").insert({
      deal_id: dealId,
      author_type: "ai",
      author_id: null,
      body_md: assessment,
    });

    // Bump activity.
    await supabase
      .from("deals")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", dealId);

    // Audit.
    const inputTokens = response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;
    await supabase.from("ai_runs").insert({
      org_id: orgId,
      deal_id: dealId,
      kind: "assessment",
      model: DEFAULT_MODEL,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost_estimate_usd: estimateCostUsd(inputTokens, outputTokens),
    });

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await supabase.from("ai_runs").insert({
      org_id: orgId,
      deal_id: dealId,
      kind: "assessment",
      error: message.slice(0, 500),
    });
    return { ok: false, error: message };
  }
}
