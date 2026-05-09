import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import {
  createAnthropicClient,
  DEFAULT_MODEL,
  estimateCostUsd,
  getOrgAnthropicKey,
} from "@/lib/ai/anthropic";
import { buildOrgContext } from "@/lib/ai/chat-context";
import { createAdminClient } from "@/lib/supabase/admin";

interface ChatRequestBody {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}

const SYSTEM_TEMPLATE = (description: string | null, thesis: string | null, context: string) => `\
You are Caliber, an in-app assistant for a venture capital firm. Answer the user's
questions about their deal pipeline using the context below. Be concise and
specific — quote deal names, stages, and key facts directly. If the answer
isn't in the context, say so plainly.

Firm description: ${description || "Not provided."}
Investment thesis: ${thesis || "Not provided."}

# Context
${context}`;

export async function POST(request: Request) {
  const membership = await getCurrentMembership();
  if (!membership) {
    return new Response("Not authenticated.", { status: 401 });
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return new Response("Invalid JSON.", { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response("messages required.", { status: 400 });
  }

  const apiKey = await getOrgAnthropicKey(membership.org.id);
  if (!apiKey) {
    return new Response(
      "No Anthropic key configured. Add one at Settings → AI to use the chatbot.",
      { status: 412 },
    );
  }

  const supabase = await createClient();
  const { data: org } = await supabase
    .from("orgs")
    .select("description, thesis")
    .eq("id", membership.org.id)
    .maybeSingle();

  const context = await buildOrgContext(membership.org.id);
  const systemPrompt = SYSTEM_TEMPLATE(org?.description ?? null, org?.thesis ?? null, context);

  const client = createAnthropicClient(apiKey);

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let inputTokens = 0;
      let outputTokens = 0;

      try {
        const response = client.messages.stream({
          model: DEFAULT_MODEL,
          max_tokens: 1024,
          system: [
            {
              type: "text",
              text: systemPrompt,
              cache_control: { type: "ephemeral" },
            },
          ],
          messages: body.messages,
        });

        for await (const event of response) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }

        const final = await response.finalMessage();
        inputTokens = final.usage.input_tokens;
        outputTokens = final.usage.output_tokens;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        controller.enqueue(encoder.encode(`\n\n[error: ${msg}]`));
      } finally {
        controller.close();

        // Audit asynchronously — we don't block the stream close on it.
        const admin = createAdminClient();
        admin
          .from("ai_runs")
          .insert({
            org_id: membership.org.id,
            kind: "chatbot",
            model: DEFAULT_MODEL,
            input_tokens: inputTokens,
            output_tokens: outputTokens,
            cost_estimate_usd: estimateCostUsd(inputTokens, outputTokens),
          })
          .then(() => {});
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
