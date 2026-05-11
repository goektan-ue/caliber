"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

export async function createContactNote(formData: FormData): Promise<Result> {
  const contactId = formData.get("contact_id") as string | null;
  const body = (formData.get("body") as string | null)?.trim();

  if (!contactId || !body) return { ok: false, error: "Note body required." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const { error } = await supabase.from("contact_notes").insert({
    contact_id: contactId,
    author_id: user.id,
    body_md: body,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/contacts/${contactId}`);
  return { ok: true };
}

export async function deleteContactNote(formData: FormData): Promise<Result> {
  const noteId = formData.get("note_id") as string | null;
  const contactId = formData.get("contact_id") as string | null;
  if (!noteId) return { ok: false, error: "Missing note id." };

  const supabase = await createClient();
  const { error } = await supabase.from("contact_notes").delete().eq("id", noteId);
  if (error) return { ok: false, error: error.message };

  if (contactId) revalidatePath(`/contacts/${contactId}`);
  return { ok: true };
}
