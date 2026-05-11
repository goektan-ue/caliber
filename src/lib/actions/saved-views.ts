"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export async function createSavedView(
  formData: FormData,
): Promise<Result<{ savedViewId: string }>> {
  const name = (formData.get("name") as string | null)?.trim();
  const path = (formData.get("path") as string | null)?.trim() || "/deals";
  const filterRaw = formData.get("filter") as string | null;
  const isShared = formData.get("is_shared") === "true";

  if (!name) return { ok: false, error: "View name is required." };

  let filter: Record<string, unknown> = {};
  if (filterRaw) {
    try {
      filter = JSON.parse(filterRaw);
    } catch {
      return { ok: false, error: "Invalid filter payload." };
    }
  }

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_views")
    .insert({
      org_id: membership.org.id,
      user_id: membership.user.id,
      name,
      path,
      is_shared: isShared,
      filter,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "Could not save view." };

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "saved_view",
    entityId: data.id,
    changes: { name, path, is_shared: isShared },
  });

  revalidatePath(path);
  return { ok: true, data: { savedViewId: data.id } };
}

export async function deleteSavedView(formData: FormData): Promise<Result> {
  const viewId = formData.get("view_id") as string | null;
  const path = (formData.get("path") as string | null) || "/deals";
  if (!viewId) return { ok: false, error: "Missing view id." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("saved_views")
    .select("name")
    .eq("id", viewId)
    .maybeSingle();

  const { error } = await supabase.from("saved_views").delete().eq("id", viewId);
  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: membership.org.id,
      action: "deleted",
      entityType: "saved_view",
      entityId: viewId,
      changes: { name: existing.name },
    });
  }

  revalidatePath(path);
  return { ok: true };
}
