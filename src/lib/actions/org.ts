"use server";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true; orgId: string } | { ok: false; error: string };

const SLUG_PATTERN = /^[a-z0-9-]+$/;

/**
 * Create an org and add the calling user as its first admin.
 *
 * Wraps the create_org_with_owner Postgres function so the org row, the first
 * org_members row, and the org_settings row land in a single transaction.
 */
export async function createOrg(formData: FormData): Promise<Result> {
  const name = (formData.get("name") as string | null)?.trim();
  const slug = (formData.get("slug") as string | null)?.trim();
  const description = (formData.get("description") as string | null)?.trim() || null;
  const thesis = (formData.get("thesis") as string | null)?.trim() || null;
  const displayName = (formData.get("display_name") as string | null)?.trim() || null;

  if (!name || !slug) {
    return { ok: false, error: "Firm name and slug are both required." };
  }

  if (!SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      error: "Slug can only contain lowercase letters, numbers, and dashes.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_org_with_owner", {
    p_name: name,
    p_slug: slug,
    p_description: description,
    p_thesis: thesis,
    p_display_name: displayName,
  });

  if (error) {
    if (
      error.message.toLowerCase().includes("duplicate") ||
      error.message.toLowerCase().includes("unique")
    ) {
      return {
        ok: false,
        error: "That slug is already taken — try another one.",
      };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true, orgId: data as string };
}
