"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";

export interface SearchResult {
  type: "deal" | "contact" | "comment";
  id: string;
  href: string;
  primary: string;
  secondary: string | null;
}

/**
 * Org-scoped fuzzy search across deals, contacts, and comment bodies.
 * Plain ILIKE for V1 — switch to Postgres FTS or pgvector once the data set
 * gets big enough that ILIKE drags.
 */
export async function searchOrg(query: string): Promise<SearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const membership = await getCurrentMembership();
  if (!membership) return [];

  const supabase = await createClient();
  const pattern = `%${trimmed}%`;

  const [{ data: deals }, { data: contacts }, { data: comments }] = await Promise.all([
    supabase
      .from("deals")
      .select("id, name, description, stage")
      .eq("org_id", membership.org.id)
      .is("deleted_at", null)
      .or(`name.ilike.${pattern},description.ilike.${pattern}`)
      .limit(8),
    supabase
      .from("contacts")
      .select("id, name, email, role")
      .eq("org_id", membership.org.id)
      .or(`name.ilike.${pattern},email.ilike.${pattern}`)
      .limit(8),
    supabase
      .from("comments")
      .select("id, deal_id, body_md, deals!inner(name, org_id)")
      .eq("deals.org_id", membership.org.id)
      .ilike("body_md", pattern)
      .is("deleted_at", null)
      .limit(8),
  ]);

  const results: SearchResult[] = [];

  for (const d of deals ?? []) {
    results.push({
      type: "deal",
      id: d.id,
      href: `/deals/${d.id}`,
      primary: d.name,
      secondary: d.description,
    });
  }
  for (const c of contacts ?? []) {
    results.push({
      type: "contact",
      id: c.id,
      href: `/contacts/${c.id}`,
      primary: c.name,
      secondary: c.email ?? null,
    });
  }
  for (const c of (comments ?? []) as Array<{
    id: string;
    deal_id: string;
    body_md: string;
    deals: { name: string } | { name: string }[];
  }>) {
    const deal = Array.isArray(c.deals) ? c.deals[0] : c.deals;
    const snippet = c.body_md.replace(/\s+/g, " ").slice(0, 120);
    results.push({
      type: "comment",
      id: c.id,
      href: `/deals/${c.deal_id}`,
      primary: snippet,
      secondary: deal ? `Comment on ${deal.name}` : null,
    });
  }

  return results;
}
