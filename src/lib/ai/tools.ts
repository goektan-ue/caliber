/**
 * Tool definitions for the Caliber chat agent.
 *
 * Read tools let Claude rummage through the pipeline; write tools let it
 * actually move deals along. All tools are scoped to the caller's org through
 * the supabase client — Claude never sees a row it shouldn't.
 */

import type { Tool } from "@anthropic-ai/sdk/resources/messages";

import { createAdminClient } from "@/lib/supabase/admin";
import { STAGE_LABEL, STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import { logAudit } from "@/lib/audit/log";

export const TOOLS: Tool[] = [
  {
    name: "search_deals",
    description:
      "Search the pipeline by deal name or description. Returns the most relevant matches with stage, owner, and last-activity timestamp. Use when the user mentions a deal by name or asks for deals matching a topic.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Free-text query, matched against name and description.",
        },
        stage: {
          type: "string",
          enum: STAGE_VALUES as unknown as string[],
          description: "Optional stage filter.",
        },
        limit: { type: "number", description: "Max rows. Default 10, cap 30." },
      },
      required: ["query"],
    },
  },
  {
    name: "list_deals_by_stage",
    description:
      "List all active deals at a specific stage, sorted by last activity. Use when the user asks 'what's in due diligence?' or similar.",
    input_schema: {
      type: "object",
      properties: {
        stage: { type: "string", enum: STAGE_VALUES as unknown as string[] },
        limit: { type: "number", description: "Default 25, cap 100." },
      },
      required: ["stage"],
    },
  },
  {
    name: "get_deal",
    description:
      "Get full details for a single deal: description, owner, country, recent comments, file list, and recent inbound emails. Use after you've found the right deal_id from a search.",
    input_schema: {
      type: "object",
      properties: { deal_id: { type: "string" } },
      required: ["deal_id"],
    },
  },
  {
    name: "search_contacts",
    description: "Search contacts by name, email, or title. Returns up to 20 matches.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    name: "get_contact",
    description:
      "Full contact profile including all deals this person appears on (matched by email when available).",
    input_schema: {
      type: "object",
      properties: { contact_id: { type: "string" } },
      required: ["contact_id"],
    },
  },
  {
    name: "recent_activity",
    description:
      "Recent events across the whole pipeline: stage transitions, comments, inbound emails, file uploads. Use when the user asks 'what happened this week?' or similar.",
    input_schema: {
      type: "object",
      properties: { days: { type: "number", description: "Look-back window. Default 7." } },
    },
  },
  {
    name: "get_pipeline_stats",
    description:
      "Counts and aggregates per stage: how many deals, average age in days, total deal-size USD. Good for high-level summaries.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "add_comment",
    description:
      "Post a comment on a deal, attributed to the current user. Use this when the user asks you to 'note that…' or 'remind the team…' or 'add a comment that…'. Be explicit in your reply that you've added the comment.",
    input_schema: {
      type: "object",
      properties: {
        deal_id: { type: "string" },
        body: { type: "string", description: "Markdown allowed." },
      },
      required: ["deal_id", "body"],
    },
  },
  {
    name: "update_deal_stage",
    description:
      "Move a deal to a new stage. Use when the user explicitly asks to 'move X to qualified' or similar. Always confirm in your reply which deal you moved and from/to.",
    input_schema: {
      type: "object",
      properties: {
        deal_id: { type: "string" },
        stage: { type: "string", enum: STAGE_VALUES as unknown as string[] },
      },
      required: ["deal_id", "stage"],
    },
  },
];

interface ToolContext {
  orgId: string;
  userId: string;
}

/**
 * Execute a tool call. Returns a stringified result suitable for feeding back
 * to the model as tool_result content. Never throws — error states come back
 * as `{ error: "..." }` so the agent can recover.
 */
export async function executeTool(
  name: string,
  rawInput: unknown,
  ctx: ToolContext,
): Promise<string> {
  try {
    const input = (rawInput ?? {}) as Record<string, unknown>;
    switch (name) {
      case "search_deals":
        return JSON.stringify(await searchDeals(input, ctx));
      case "list_deals_by_stage":
        return JSON.stringify(await listDealsByStage(input, ctx));
      case "get_deal":
        return JSON.stringify(await getDeal(input, ctx));
      case "search_contacts":
        return JSON.stringify(await searchContacts(input, ctx));
      case "get_contact":
        return JSON.stringify(await getContact(input, ctx));
      case "recent_activity":
        return JSON.stringify(await recentActivity(input, ctx));
      case "get_pipeline_stats":
        return JSON.stringify(await pipelineStats(ctx));
      case "add_comment":
        return JSON.stringify(await addComment(input, ctx));
      case "update_deal_stage":
        return JSON.stringify(await updateDealStage(input, ctx));
      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }
  } catch (err) {
    return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
  }
}

// -----------------------------------------------------------------------------
// Tool implementations
// -----------------------------------------------------------------------------

async function searchDeals(input: Record<string, unknown>, ctx: ToolContext) {
  const query = String(input.query ?? "");
  const stage = input.stage as Stage | undefined;
  const limit = Math.min(Number(input.limit ?? 10) || 10, 30);

  const supabase = createAdminClient();
  let q = supabase
    .from("deals")
    .select("id, name, description, stage, owner_id, last_activity_at, country")
    .eq("org_id", ctx.orgId)
    .is("deleted_at", null)
    .order("last_activity_at", { ascending: false })
    .limit(limit);

  if (query) q = q.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
  if (stage) q = q.eq("stage", stage);

  const { data, error } = await q;
  if (error) return { error: error.message };
  return { deals: data ?? [] };
}

async function listDealsByStage(input: Record<string, unknown>, ctx: ToolContext) {
  const stage = input.stage as Stage;
  const limit = Math.min(Number(input.limit ?? 25) || 25, 100);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("deals")
    .select("id, name, description, owner_id, last_activity_at, country")
    .eq("org_id", ctx.orgId)
    .eq("stage", stage)
    .is("deleted_at", null)
    .order("last_activity_at", { ascending: false })
    .limit(limit);
  if (error) return { error: error.message };
  return { stage: STAGE_LABEL[stage], count: data?.length ?? 0, deals: data ?? [] };
}

async function getDeal(input: Record<string, unknown>, ctx: ToolContext) {
  const dealId = String(input.deal_id ?? "");
  const supabase = createAdminClient();

  const { data: deal } = await supabase
    .from("deals")
    .select(
      "id, name, description, website, country, stage, status, owner_id, priority, sector, round, deal_size_usd, source_type, source_notes, created_at, last_activity_at",
    )
    .eq("id", dealId)
    .eq("org_id", ctx.orgId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!deal) return { error: "Deal not found or not in your org." };

  const [{ data: comments }, { data: files }, { data: contacts }, { data: mails }] =
    await Promise.all([
      supabase
        .from("comments")
        .select("body_md, author_type, created_at")
        .eq("deal_id", dealId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("files")
        .select("filename, mime_type, size_bytes, created_at")
        .eq("deal_id", dealId)
        .order("created_at", { ascending: false }),
      supabase
        .from("contacts")
        .select("id, name, email, title, role")
        .eq("deal_id", dealId)
        .order("created_at", { ascending: true }),
      supabase
        .from("mail_items")
        .select("subject, from_address, received_at")
        .eq("deal_id", dealId)
        .order("received_at", { ascending: false })
        .limit(10),
    ]);

  return {
    deal,
    comments: comments ?? [],
    files: files ?? [],
    contacts: contacts ?? [],
    recent_mails: mails ?? [],
  };
}

async function searchContacts(input: Record<string, unknown>, ctx: ToolContext) {
  const query = String(input.query ?? "");
  const supabase = createAdminClient();
  let q = supabase
    .from("contacts")
    .select("id, name, email, title, role, deal_id")
    .eq("org_id", ctx.orgId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (query) {
    q = q.or(`name.ilike.%${query}%,email.ilike.%${query}%,title.ilike.%${query}%`);
  }
  const { data, error } = await q;
  if (error) return { error: error.message };
  return { contacts: data ?? [] };
}

async function getContact(input: Record<string, unknown>, ctx: ToolContext) {
  const contactId = String(input.contact_id ?? "");
  const supabase = createAdminClient();
  const { data: contact } = await supabase
    .from("contacts")
    .select("id, name, email, title, role, linkedin_url, deal_id")
    .eq("id", contactId)
    .eq("org_id", ctx.orgId)
    .maybeSingle();
  if (!contact) return { error: "Contact not found." };

  // Find all deals where this email appears
  const email = contact.email;
  let linkedDeals: Array<{ id: string; name: string; stage: string }> = [];
  if (email) {
    const { data: rows } = await supabase
      .from("contacts")
      .select("deal_id, deals!inner(id, name, stage)")
      .eq("org_id", ctx.orgId)
      .ilike("email", email);
    const unique = new Map<string, { id: string; name: string; stage: string }>();
    for (const r of (rows ?? []) as unknown as Array<{
      deals:
        | { id: string; name: string; stage: string }
        | { id: string; name: string; stage: string }[];
    }>) {
      const d = Array.isArray(r.deals) ? r.deals[0] : r.deals;
      if (d) unique.set(d.id, d);
    }
    linkedDeals = Array.from(unique.values());
  }
  return { contact, linked_deals: linkedDeals };
}

async function recentActivity(input: Record<string, unknown>, ctx: ToolContext) {
  const days = Math.max(1, Math.min(Number(input.days ?? 7) || 7, 90));
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("activity_feed", {
    p_org_id: ctx.orgId,
    p_limit: 50,
    p_offset: 0,
    p_actor_id: null,
  });
  if (error) return { error: error.message };
  const cutoff = new Date(Date.now() - days * 86400000);
  const events = ((data as Array<{ created_at: string }>) ?? []).filter(
    (e) => new Date(e.created_at) >= cutoff,
  );
  return { window_days: days, count: events.length, events };
}

async function pipelineStats(ctx: ToolContext) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("deal_stats", { p_org_id: ctx.orgId });
  if (error) return { error: error.message };
  return { stats: data ?? [] };
}

async function addComment(input: Record<string, unknown>, ctx: ToolContext) {
  const dealId = String(input.deal_id ?? "");
  const body = String(input.body ?? "").trim();
  if (!dealId || !body) return { error: "deal_id and body are required." };

  const supabase = createAdminClient();
  // Verify ownership.
  const { data: deal } = await supabase
    .from("deals")
    .select("id, name, org_id")
    .eq("id", dealId)
    .maybeSingle();
  if (!deal || deal.org_id !== ctx.orgId) return { error: "Deal not in your org." };

  const { data: inserted, error } = await supabase
    .from("comments")
    .insert({ deal_id: dealId, author_type: "user", author_id: ctx.userId, body_md: body })
    .select("id, created_at")
    .single();
  if (error) return { error: error.message };

  await supabase
    .from("deals")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  await logAudit({
    orgId: ctx.orgId,
    action: "commented",
    entityType: "deal",
    entityId: dealId,
    changes: { source: "chat-agent", comment_id: inserted.id, preview: body.slice(0, 140) },
  });

  return {
    ok: true,
    comment_id: inserted.id,
    deal_name: deal.name,
    posted_at: inserted.created_at,
  };
}

async function updateDealStage(input: Record<string, unknown>, ctx: ToolContext) {
  const dealId = String(input.deal_id ?? "");
  const stage = input.stage as Stage;
  if (!dealId || !STAGE_VALUES.includes(stage)) return { error: "Invalid deal_id or stage." };

  const supabase = createAdminClient();
  const { data: deal } = await supabase
    .from("deals")
    .select("id, name, org_id, stage")
    .eq("id", dealId)
    .maybeSingle();
  if (!deal || deal.org_id !== ctx.orgId) return { error: "Deal not in your org." };

  const fromStage = deal.stage;
  const { error } = await supabase
    .from("deals")
    .update({ stage, last_activity_at: new Date().toISOString() })
    .eq("id", dealId);
  if (error) return { error: error.message };

  if (fromStage !== stage) {
    await supabase.from("deal_history").insert({
      deal_id: dealId,
      actor_id: ctx.userId,
      event_type: "stage_change",
      from_value: fromStage,
      to_value: stage,
    });
  }

  await logAudit({
    orgId: ctx.orgId,
    action: "stage_changed",
    entityType: "deal",
    entityId: dealId,
    changes: { source: "chat-agent", from: fromStage, to: stage },
  });

  return {
    ok: true,
    deal_name: deal.name,
    from_stage: STAGE_LABEL[fromStage as Stage],
    to_stage: STAGE_LABEL[stage],
  };
}
