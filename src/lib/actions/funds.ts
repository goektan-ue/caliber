"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";

type Result = { ok: true } | { ok: false; error: string };

export async function createFund(formData: FormData): Promise<Result> {
  const name = (formData.get("name") as string | null)?.trim();
  if (!name) return { ok: false, error: "Fund name is required." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { error } = await supabase.from("funds").insert({ org_id: membership.org.id, name });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/funds");
  return { ok: true };
}

export async function deleteFund(formData: FormData): Promise<Result> {
  const fundId = formData.get("fund_id") as string | null;
  if (!fundId) return { ok: false, error: "Missing fund id." };

  const supabase = await createClient();
  const { error } = await supabase.from("funds").delete().eq("id", fundId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/funds");
  return { ok: true };
}
