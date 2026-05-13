/**
 * Tool definitions for the Caliber chat agent.
 *
 * Read tools let Claude rummage through the pipeline; write tools let it
 * actually move deals along. All tools are scoped to the caller's org through
 * the supabase client — Claude never sees a row it shouldn't.
 */

import type {
  Base64PDFSource,
  DocumentBlockParam,
  Tool,
} from "@anthropic-ai/sdk/resources/messages";

import { createAdminClient } from "@/lib/supabase/admin";
import { STAGE_LABEL, STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import { logAudit } from "@/lib/audit/log";
import { embed, isVoyageConfigured } from "@/lib/ai/embeddings";

/**
 * Tool execution can either return plain text (most tools) or text plus a list
 * of document blocks (e.g. read_pdf returns the actual PDF inline so the model
 * can read it). The route handler folds documents into the user message that
 * carries the tool_result.
 */
export interface ToolExecutionResult {
  text: string;
  documents?: DocumentBlockParam[];
}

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
  {
    name: "read_pdf",
    description:
      "Load a PDF file (pitch deck, term sheet, supporting doc) into the conversation so you can read its contents directly. Use when the user asks you to *read* a specific deck, or when you need to see charts/layouts/tables. Get the file_id from get_deal first. Only works on PDFs. Costs more than search_documents — prefer search_documents for broad questions across many decks.",
    input_schema: {
      type: "object",
      properties: { file_id: { type: "string" } },
      required: ["file_id"],
    },
  },
  {
    name: "search_documents",
    description:
      "Semantic search across all indexed PDF chunks (pitch decks, supporting docs). Returns the most relevant excerpts with deal context. Use FIRST when the user asks a broad question across many decks ('which deals mention X', 'who's working on Y') — much cheaper and faster than reading individual PDFs. Optionally scope to a single deal_id.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Natural-language question or phrase to find." },
        deal_id: { type: "string", description: "Optional: scope to a single deal." },
        limit: { type: "number", description: "Max chunks. Default 8, cap 20." },
      },
      required: ["query"],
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
): Promise<ToolExecutionResult> {
  try {
    const input = (rawInput ?? {}) as Record<string, unknown>;
    switch (name) {
      case "search_deals":
        return text(await searchDeals(input, ctx));
      case "list_deals_by_stage":
        return text(await listDealsByStage(input, ctx));
      case "get_deal":
        return text(await getDeal(input, ctx));
      case "search_contacts":
        return text(await searchContacts(input, ctx));
      case "get_contact":
        return text(await getContact(input, ctx));
      case "recent_activity":
        return text(await recentActivity(input, ctx));
      case "get_pipeline_stats":
        return text(await pipelineStats(ctx));
      case "add_comment":
        return text(await addComment(input, ctx));
      case "update_deal_stage":
        return text(await updateDealStage(input, ctx));
      case "read_pdf":
        return await readPdf(input, ctx);
      case "search_documents":
        return text(await searchDocuments(input, ctx));
      default:
        return text({ error: `Unknown tool: ${name}` });
    }
  } catch (err) {
    return text({ error: err instanceof Error ? err.message : String(err) });
  }
}

function text(payload: unknown): ToolExecutionResult {
  return { text: JSON.stringify(payload) };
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

/**
 * Anthropic accepts PDFs up to 32 MB. We refuse anything larger up-front so the
 * model gets a clean error instead of a vague API failure.
 */
const MAX_PDF_SIZE_BYTES = 30 * 1024 * 1024;

async function readPdf(
  input: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecutionResult> {
  const fileId = String(input.file_id ?? "");
  if (!fileId) return { text: JSON.stringify({ error: "file_id required" }) };

  const supabase = createAdminClient();
  const { data: file } = await supabase
    .from("files")
    .select("id, filename, storage_path, mime_type, size_bytes, deals!inner(org_id)")
    .eq("id", fileId)
    .maybeSingle();

  if (!file) return { text: JSON.stringify({ error: "File not found" }) };

  const joined = file as unknown as { deals: { org_id: string } | { org_id: string }[] };
  const orgId = Array.isArray(joined.deals) ? joined.deals[0]?.org_id : joined.deals?.org_id;
  if (orgId !== ctx.orgId) return { text: JSON.stringify({ error: "Not authorized" }) };

  const mime = (file.mime_type ?? "").toLowerCase();
  const isPdf = mime.includes("pdf") || (file.filename ?? "").toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return {
      text: JSON.stringify({
        error: "Not a PDF",
        filename: file.filename,
        mime_type: file.mime_type,
      }),
    };
  }

  if (file.size_bytes && file.size_bytes > MAX_PDF_SIZE_BYTES) {
    return {
      text: JSON.stringify({
        error: "PDF too large (max 30 MB).",
        filename: file.filename,
        size_bytes: file.size_bytes,
      }),
    };
  }

  const { data: blob, error } = await supabase.storage
    .from("deal-files")
    .download(file.storage_path);
  if (error || !blob) {
    return { text: JSON.stringify({ error: `Storage download failed: ${error?.message}` }) };
  }

  const buffer = Buffer.from(await blob.arrayBuffer());
  const base64 = buffer.toString("base64");

  const source: Base64PDFSource = {
    type: "base64",
    media_type: "application/pdf",
    data: base64,
  };

  return {
    text: JSON.stringify({
      ok: true,
      filename: file.filename,
      size_kb: Math.round(buffer.byteLength / 1024),
      note: "PDF contents are attached to this message — read the document block to see what's inside.",
    }),
    documents: [
      {
        type: "document",
        source,
        title: file.filename,
        cache_control: { type: "ephemeral" },
      },
    ],
  };
}

async function searchDocuments(input: Record<string, unknown>, ctx: ToolContext) {
  const query = String(input.query ?? "").trim();
  const dealId = (input.deal_id as string | undefined) || null;
  const limit = Math.min(Number(input.limit ?? 8) || 8, 20);

  if (!query) return { error: "query is required" };
  if (!isVoyageConfigured()) {
    return {
      error: "Document search is not configured. Ask the firm admin to set VOYAGE_API_KEY.",
    };
  }

  const [queryVec] = await embed([query], "query");
  if (!queryVec) return { error: "Failed to compute query embedding" };

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("match_documents_admin", {
    p_org_id: ctx.orgId,
    p_embedding: queryVec,
    p_limit: limit,
    p_deal_id: dealId,
    p_threshold: 0.55,
  });
  if (error) return { error: error.message };

  type Row = {
    id: string;
    deal_id: string;
    content: string;
    metadata: Record<string, unknown>;
    similarity: number;
  };
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) {
    return { query, results: [], note: "No relevant chunks indexed for this query." };
  }

  // Fetch deal names in one round-trip so the model can quote them.
  const dealIds = Array.from(new Set(rows.map((r) => r.deal_id).filter(Boolean)));
  const { data: deals } = await supabase.from("deals").select("id, name, stage").in("id", dealIds);
  const dealMap = new Map<string, { name: string; stage: string }>();
  for (const d of (deals ?? []) as Array<{ id: string; name: string; stage: string }>) {
    dealMap.set(d.id, { name: d.name, stage: d.stage });
  }

  return {
    query,
    count: rows.length,
    results: rows.map((r) => ({
      deal_id: r.deal_id,
      deal_name: dealMap.get(r.deal_id)?.name ?? null,
      deal_stage: dealMap.get(r.deal_id)?.stage ?? null,
      filename: (r.metadata as { filename?: string })?.filename ?? null,
      similarity: Number(r.similarity.toFixed(3)),
      excerpt: r.content,
    })),
  };
}
