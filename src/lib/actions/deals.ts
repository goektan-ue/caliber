"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { STAGE_VALUES, type Stage } from "@/lib/constants/stages";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export async function createDeal(formData: FormData): Promise<Result<{ dealId: string }>> {
  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const name = (formData.get("name") as string | null)?.trim();
  if (!name) return { ok: false, error: "Name is required." };

  const description = (formData.get("description") as string | null)?.trim() || null;
  const website = (formData.get("website") as string | null)?.trim() || null;
  const country = (formData.get("country") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .insert({
      org_id: membership.org.id,
      name,
      description,
      website,
      country,
      stage: "lead",
      status: "active",
      owner_id: membership.user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "Could not create deal." };

  revalidatePath("/deals");
  return { ok: true, data: { dealId: data.id } };
}

export async function updateDealStage(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const stage = formData.get("stage") as string | null;

  if (!dealId || !stage) return { ok: false, error: "Missing deal or stage." };
  if (!STAGE_VALUES.includes(stage as Stage)) {
    return { ok: false, error: "Invalid stage." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ stage, last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function updateDealDetails(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const name = (formData.get("name") as string | null)?.trim();
  if (!dealId || !name) return { ok: false, error: "Deal id and name are required." };

  const description = (formData.get("description") as string | null)?.trim() || null;
  const website = (formData.get("website") as string | null)?.trim() || null;
  const country = (formData.get("country") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ name, description, website, country })
    .eq("id", dealId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function setDealOwner(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const ownerId = (formData.get("owner_id") as string | null) || null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();
  const { error } = await supabase.from("deals").update({ owner_id: ownerId }).eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/deals");
  return { ok: true };
}

export async function softDeleteDeal(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  if (!dealId) return { ok: false, error: "Missing deal id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("deals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", dealId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/deals");
  return { ok: true };
}
