"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Save (or replace) the org's Anthropic API key.
 *
 * NOTE: stored as plaintext in `anthropic_api_key_encrypted` for V1. Proper
 * encryption via Supabase Vault is on the follow-up list. RLS already limits
 * the column to org admins.
 */
export async function setAnthropicKey(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const key = (formData.get("anthropic_api_key") as string | null)?.trim();

  if (!orgId || !key) return { ok: false, error: "Org ID and key are required." };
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

export async function updateAiToggles(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  if (!orgId) return { ok: false, error: "Org ID is required." };

  const aiAutoAssess = formData.get("ai_auto_assess") === "on";
  const aiAutoTag = formData.get("ai_auto_tag") === "on";
  const aiAutoEnrich = formData.get("ai_auto_enrich") === "on";

  const supabase = await createClient();
  const { error } = await supabase.from("org_settings").upsert(
    {
      org_id: orgId,
      ai_auto_assess: aiAutoAssess,
      ai_auto_tag: aiAutoTag,
      ai_auto_enrich: aiAutoEnrich,
    },
    { onConflict: "org_id" },
  );

  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/ai");
  return { ok: true };
}

export async function setSlackWebhook(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const webhookUrl = (formData.get("slack_webhook_url") as string | null)?.trim() || null;

  if (!orgId) return { ok: false, error: "Org ID is required." };
  if (webhookUrl && !webhookUrl.startsWith("https://hooks.slack.com/")) {
    return { ok: false, error: "Slack webhook URLs start with https://hooks.slack.com/" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("org_settings")
    .upsert({ org_id: orgId, slack_webhook_url: webhookUrl }, { onConflict: "org_id" });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/integrations");
  return { ok: true };
}
