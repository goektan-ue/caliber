import { createAdminClient } from "@/lib/supabase/admin";
import { STAGE_LABEL, type Stage } from "@/lib/constants/stages";

interface DealRow {
  id: string;
  name: string;
  description: string | null;
  stage: Stage;
  status: string;
  last_activity_at: string;
  country: string | null;
  website: string | null;
}

interface CommentRow {
  body_md: string;
  author_type: "user" | "ai";
  created_at: string;
  deals: { id: string; name: string } | null;
}

/**
 * Build a compact text context for the chat model. V1 uses simple stuffing —
 * we feed the most recent ~50 deals plus their AI assessments. Once the
 * pgvector pipeline is in, this gets replaced with vector retrieval keyed
 * to the user's question.
 */
export async function buildOrgContext(orgId: string): Promise<string> {
  const supabase = createAdminClient();

  const { data: deals } = await supabase
    .from("deals")
    .select("id, name, description, stage, status, last_activity_at, country, website")
    .eq("org_id", orgId)
    .is("deleted_at", null)
    .order("last_activity_at", { ascending: false })
    .limit(50);

  // Pull AI assessments and recent user comments for richer context.
  const { data: comments } = await supabase
    .from("comments")
    .select("body_md, author_type, created_at, deals!inner(id, name, org_id)")
    .eq("deals.org_id", orgId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(80);

  const dealRows = (deals ?? []) as DealRow[];
  const commentRows = (comments ?? []) as unknown as CommentRow[];

  if (dealRows.length === 0) {
    return "The org has no deals yet.";
  }

  const lines: string[] = [];
  lines.push(`# Pipeline (${dealRows.length} deals)`);
  for (const d of dealRows) {
    lines.push(
      `- ${d.name} | ${STAGE_LABEL[d.stage]} | ${d.country ?? "—"} | last activity ${d.last_activity_at.slice(0, 10)}`,
    );
    if (d.description) lines.push(`  ${d.description}`);
  }

  if (commentRows.length > 0) {
    lines.push("");
    lines.push(`# Recent activity (${commentRows.length} comments)`);
    for (const c of commentRows.slice(0, 30)) {
      const dealName = c.deals?.name ?? "Unknown deal";
      const tag = c.author_type === "ai" ? "[AI]" : "[user]";
      const body = c.body_md.replace(/\s+/g, " ").slice(0, 280);
      lines.push(`- ${tag} ${dealName}: ${body}`);
    }
  }

  return lines.join("\n");
}
