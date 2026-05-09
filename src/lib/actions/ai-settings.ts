"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Save (or replace) the org's Anthropic API key.
 *
 * NOTE: stored as plaintext in `anthropic_api_key_encrypted` for V1. Proper
 * encryption via Supabase Vault is on the follow-up list. RLS already limits
 * the column to org admins, and the value never leaves the server — server
 * actions read it for outbound API calls but it's never sent to the client.
 */
export async function setAnthropicKey(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const key = (formData.get("anthropic_api_key") as string | null)?.trim();

  if (!orgId || !key) {
    return { ok: false, error: "Org ID and key are required." };
  }
  if (!key.startsWith("sk-ant-")) {
    return { ok: false, error: "That doesn't look like an Anthropic API key (sk-ant-…)." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("org_settings")
    .upsert({ org_id: orgId, anthropic_api_key_encrypted: key }, { onConflict: "org_id" });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/ai");
  return { ok: true };
}

export async function clearAnthropicKey(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  if (!orgId) return { ok: false, error: "Org ID is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("org_settings")
    .update({ anthropic_api_key_encrypted: null })
    .eq("org_id", orgId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/ai");
  return { ok: true };
}
