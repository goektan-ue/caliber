"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

const SLUG_PATTERN = /^[a-z0-9-]+$/;

/**
 * Create an org and add the calling user as its first admin.
 *
 * Wraps the create_org_with_owner Postgres function so the org row, the first
 * org_members row, and the org_settings row land in a single transaction.
 */
export async function createOrg(formData: FormData): Promise<Result<{ orgId: string }>> {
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
      return { ok: false, error: "That slug is already taken — try another one." };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true, data: { orgId: data as string } };
}

/**
 * Update org metadata (name, description, thesis). RLS enforces admin-only.
 */
export async function updateOrg(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const name = (formData.get("name") as string | null)?.trim();
  const description = (formData.get("description") as string | null)?.trim() || null;
  const thesis = (formData.get("thesis") as string | null)?.trim() || null;

  if (!orgId || !name) {
    return { ok: false, error: "Org ID and name are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("orgs")
    .update({ name, description, thesis })
    .eq("id", orgId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/organization");
  revalidatePath("/dashboard");
  return { ok: true };
}
