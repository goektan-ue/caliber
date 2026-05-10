"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

export async function createCustomField(formData: FormData): Promise<Result> {
  const orgId = formData.get("org_id") as string | null;
  const entityType = formData.get("entity_type") as string | null;
  const fieldName = (formData.get("field_name") as string | null)?.trim();
  const fieldType = formData.get("field_type") as string | null;
  const optionsRaw = (formData.get("field_options_text") as string | null)?.trim();

  if (!orgId || !entityType || !fieldName || !fieldType) {
    return { ok: false, error: "All fields are required." };
  }
  if (!["deal", "contact"].includes(entityType)) {
    return { ok: false, error: "Invalid entity." };
  }
  if (!["text", "number", "date", "boolean", "select"].includes(fieldType)) {
    return { ok: false, error: "Invalid field type." };
  }

  const fieldOptions =
    fieldType === "select" && optionsRaw
      ? optionsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : null;

  const supabase = await createClient();
  const { error } = await supabase.from("custom_field_definitions").insert({
    org_id: orgId,
    entity_type: entityType,
    field_name: fieldName,
    field_type: fieldType,
    field_options: fieldOptions,
  });

  if (error) {
    if (error.message.includes("duplicate")) {
      return { ok: false, error: "A field with that name already exists for this entity." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/custom-fields");
  return { ok: true };
}

export async function deleteCustomField(formData: FormData): Promise<Result> {
  const fieldId = formData.get("field_id") as string | null;
  if (!fieldId) return { ok: false, error: "Missing field id." };

  const supabase = await createClient();
  const { error } = await supabase.from("custom_field_definitions").delete().eq("id", fieldId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings/custom-fields");
  return { ok: true };
}
