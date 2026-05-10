import {
  createAnthropicClient,
  DEFAULT_MODEL,
  estimateCostUsd,
  getOrgAnthropicKey,
} from "@/lib/ai/anthropic";
import { createAdminClient } from "@/lib/supabase/admin";

interface RunMemoArgs {
  orgId: string;
  dealId: string;
}

const SYSTEM_PROMPT = (description: string | null, thesis: string | null) => `\
You are a partner at a venture capital firm preparing a full investment memo
for an upcoming Investment Committee discussion.

Firm description: ${description || "Not provided."}
Investment thesis: ${thesis || "Not provided."}

Write a structured Markdown memo with these sections:
1. **Summary** — one-paragraph executive summary
2. **Company** — what they do, the science / technology, the team
3. **Market** — size, dynamics, key competitive forces
4. **Traction** — paying customers, pilots, signal so far
5. **Fit with thesis** — direct mapping against the firm's investment criteria
6. **Risks** — the three biggest concerns we must diligence
7. **Recommendation** — Pass / Hold / Take a meeting / Lead / Co-invest, with a sentence of justification

Be specific and direct. Do not hedge unless the data forces it. Cite specific
numbers, names, and facts from the context — don't invent any.`;

/**
 * Generate a deeper, structured investment memo from all available context on
 * the deal: description, comments (incl. previous AI assessments), contacts,
 * mail items. Posts the result as a comment with author_type='ai' so it lands
 * in the activity feed.
 */
export async function runMemoGeneration({
  orgId,
  dealId,
}: RunMemoArgs): Promise<{ ok: true; memo: string } | { ok: false; error: string }> {
  const supabase = createAdminClient();

  const apiKey = await getOrgAnthropicKey(orgId);
  if (!apiKey) {
    return { ok: false, error: "Add an Anthropic API key in Settings → AI to use this." };
  }

  const [{ data: org }, { data: deal }, { data: comments }, { data: contacts }, { data: mails }] =
    await Promise.all([
      supabase.from("orgs").select("description, thesis").eq("id", orgId).maybeSingle(),
      supabase
        .from("deals")
        .select("name, description, website, country, sector, round, deal_size_usd, stage")
        .eq("id", dealId)
        .maybeSingle(),
      supabase
        .from("comments")
        .select("author_type, body_md, created_at")
        .eq("deal_id", dealId)
        .is("deleted_at", null)
        .order("created_at", { ascending: true }),
      supabase.from("contacts").select("name, role, title, email").eq("deal_id", dealId),
      supabase
        .from("mail_items")
        .select("subject, body_text, from_address")
        .eq("deal_id", dealId)
        .order("received_at", { ascending: true })
        .limit(10),
    ]);

  if (!deal) return { ok: false, error: "Deal not found." };

  const contextParts: string[] = [
    `# Deal: ${deal.name}`,
    deal.description ? `Description: ${deal.description}` : "",
    deal.website ? `Website: ${deal.website}` : "",
    deal.country ? `Country: ${deal.country}` : "",
    deal.sector ? `Sector: ${deal.sector}` : "",
    deal.round ? `Round: ${deal.round}` : "",
    deal.deal_size_usd ? `Deal size: $${deal.deal_size_usd.toLocaleString()}` : "",
    deal.stage ? `Current stage: ${deal.stage}` : "",
  ].filter(Boolean);

  if (contacts && contacts.length > 0) {
    contextParts.push(
      "\n## Contacts",
      ...contacts.map(
        (c) =>
          `- ${c.name}${c.role ? ` (${c.role})` : ""}${c.title ? ` — ${c.title}` : ""}${c.email ? ` <${c.email}>` : ""}`,
      ),
    );
  }

  if (comments && comments.length > 0) {
    contextParts.push(
      "\n## Comments and notes",
      ...comments.map((c) => `[${c.author_type === "ai" ? "AI" : "Team"}] ${c.body_md}`),
    );
  }

  if (mails && mails.length > 0) {
    contextParts.push(
      "\n## Email threads",
      ...mails.map(
        (m) =>
          `From ${m.from_address ?? "?"} — ${m.subject ?? ""}\n${(m.body_text ?? "").slice(0, 500)}`,
      ),
    );
  }

  const client = createAnthropicClient(apiKey);

  try {
    const response = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 2048,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT(org?.description ?? null, org?.thesis ?? null),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Write a full investment memo from the following context:\n\n${contextParts.join("\n")}`,
        },
      ],
    });

    const memo = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("\n")
      .trim();

    if (!memo) return { ok: false, error: "Empty memo from model." };

    await supabase.from("comments").insert({
      deal_id: dealId,
      author_type: "ai",
      author_id: null,
      body_md: `📋 **Investment Memo**\n\n${memo}`,
    });

    await supabase
      .from("deals")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", dealId);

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

    return { ok: true, memo };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
}
