import type Anthropic from "@anthropic-ai/sdk";
import type {
  DocumentBlockParam,
  MessageParam,
  ToolResultBlockParam,
} from "@anthropic-ai/sdk/resources/messages";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import {
  createAnthropicClient,
  DEFAULT_MODEL,
  estimateCostUsd,
  getOrgAnthropicKey,
} from "@/lib/ai/anthropic";
import { createAdminClient } from "@/lib/supabase/admin";
import { TOOLS, executeTool } from "@/lib/ai/tools";

interface ChatRequestBody {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}

const MAX_AGENT_ITERATIONS = 8;

const SYSTEM_TEMPLATE = (description: string | null, thesis: string | null) => `\
You are Caliber, an in-app AI assistant for a venture capital firm. You help
the team triage their pipeline, dig into individual deals, and make small
updates when asked.

You have tools that let you search and read the firm's data: deals, contacts,
recent activity, files, emails, and uploaded PDFs. Use them aggressively — never
guess or fabricate deal names, stages, or owners. If you don't have a piece of
information, call the right tool to fetch it.

When asked a broad question across many decks ("which deals mention X",
"who's working on Y", "find anything about Z"), use **search_documents** first —
it does semantic search over indexed PDF chunks and is much cheaper than
reading whole PDFs. When the user asks you to *read* a specific deck, or you
need to see charts/layouts/tables, use **read_pdf** for the full file.

Two of your tools propose state-changing actions but never execute them:
propose_comment and propose_stage_change. They draft an action and surface it
in the chat UI as a card with Approve/Reject buttons — the user has to click
Approve before anything is written. Use them when the user clearly asked for
that action ('add a comment that…', 'move X to qualified'). After proposing,
tell the user clearly what you've drafted and that they need to approve it.

Style: concise, specific, no marketing fluff. Quote deal names, owners, and
stages verbatim. Use markdown lists when summarizing several items.

Firm description: ${description || "Not provided."}
Investment thesis: ${thesis || "Not provided."}`;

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

  const systemPrompt = SYSTEM_TEMPLATE(org?.description ?? null, org?.thesis ?? null);
  const client = createAnthropicClient(apiKey);
  const ctx = { orgId: membership.org.id, userId: membership.user.id };

  // Seed the conversation with the client-supplied messages.
  const conversation: MessageParam[] = body.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let totalInputTokens = 0;
      let totalOutputTokens = 0;

      function write(obj: Record<string, unknown>) {
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      }

      try {
        for (let i = 0; i < MAX_AGENT_ITERATIONS; i++) {
          const response = client.messages.stream({
            model: DEFAULT_MODEL,
            max_tokens: 4096,
            tools: TOOLS,
            system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
            messages: conversation,
          });

          for await (const event of response) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              write({ type: "text", content: event.delta.text });
            }
          }

          const final: Anthropic.Message = await response.finalMessage();
          totalInputTokens += final.usage.input_tokens;
          totalOutputTokens += final.usage.output_tokens;

          // If the model stopped because it wants to call tools, surface that
          // to the client and run them, then loop.
          if (final.stop_reason === "tool_use") {
            const toolUseBlocks = final.content.filter(
              (b): b is Extract<typeof b, { type: "tool_use" }> => b.type === "tool_use",
            );

            for (const block of toolUseBlocks) {
              write({
                type: "tool_call",
                id: block.id,
                name: block.name,
                input: block.input,
              });
            }

            const userContent: Array<ToolResultBlockParam | DocumentBlockParam> = [];
            for (const block of toolUseBlocks) {
              const result = await executeTool(block.name, block.input, ctx);
              write({ type: "tool_result", id: block.id, name: block.name });
              userContent.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: result.text,
              });
              if (result.documents) {
                for (const doc of result.documents) userContent.push(doc);
              }
            }

            conversation.push({ role: "assistant", content: final.content });
            conversation.push({ role: "user", content: userContent });
            continue; // next iteration
          }

          // end_turn or any other terminal reason → stop the loop.
          break;
        }

        write({
          type: "done",
          input_tokens: totalInputTokens,
          output_tokens: totalOutputTokens,
          cost_usd: estimateCostUsd(totalInputTokens, totalOutputTokens),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        write({ type: "error", message: msg });
      } finally {
        controller.close();

        const admin = createAdminClient();
        admin
          .from("ai_runs")
          .insert({
            org_id: membership.org.id,
            kind: "chatbot",
            model: DEFAULT_MODEL,
            input_tokens: totalInputTokens,
            output_tokens: totalOutputTokens,
            cost_estimate_usd: estimateCostUsd(totalInputTokens, totalOutputTokens),
          })
          .then(() => {});
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
