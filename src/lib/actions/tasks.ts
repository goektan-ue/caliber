"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export async function createTask(formData: FormData): Promise<Result<{ taskId: string }>> {
  const dealId = formData.get("deal_id") as string | null;
  const title = (formData.get("title") as string | null)?.trim();
  const description = (formData.get("description") as string | null)?.trim() || null;
  const dueDateRaw = (formData.get("due_date") as string | null)?.trim() || null;
  const assignedTo = (formData.get("assigned_to") as string | null) || null;

  if (!dealId || !title) return { ok: false, error: "Deal and title are required." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      deal_id: dealId,
      title,
      description,
      due_date: dueDateRaw,
      assigned_to: assignedTo,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not create task." };

  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/tasks");
  return { ok: true, data: { taskId: data.id } };
}

export async function toggleTaskCompletion(formData: FormData): Promise<Result> {
  const taskId = formData.get("task_id") as string | null;
  const completed = formData.get("completed") === "true";
  if (!taskId) return { ok: false, error: "Missing task id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq("id", taskId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/tasks");
  return { ok: true };
}

export async function deleteTask(formData: FormData): Promise<Result> {
  const taskId = formData.get("task_id") as string | null;
  if (!taskId) return { ok: false, error: "Missing task id." };

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/tasks");
  return { ok: true };
}
