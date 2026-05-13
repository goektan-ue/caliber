"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";
import { extractPdfText } from "@/lib/ai/pdf-text";
import { ingestPdfText, isVoyageConfigured } from "@/lib/ai/embeddings";

type Result = { ok: true } | { ok: false; error: string };

const BUCKET = "deal-files";

/**
 * Upload a file to Supabase Storage and record its metadata.
 *
 * Path layout: <org_id>/<deal_id>/<random>-<original-filename>
 * The org_id prefix lets RLS gate access without an extra DB query per file.
 */
export async function uploadDealFile(formData: FormData): Promise<Result> {
  const dealId = formData.get("deal_id") as string | null;
  const file = formData.get("file") as File | null;

  if (!dealId || !file || file.size === 0) {
    return { ok: false, error: "Missing deal id or file." };
  }

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();

  // Sanity-check the deal belongs to the user's org.
  const { data: deal } = await supabase
    .from("deals")
    .select("id, org_id")
    .eq("id", dealId)
    .maybeSingle();
  if (!deal || deal.org_id !== membership.org.id) {
    return { ok: false, error: "Deal not found." };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const random = crypto.randomUUID();
  const path = `${membership.org.id}/${dealId}/${random}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) return { ok: false, error: uploadError.message };

  const { data: inserted, error: dbError } = await supabase
    .from("files")
    .insert({
      deal_id: dealId,
      storage_path: path,
      filename: file.name,
      mime_type: file.type || null,
      size_bytes: file.size,
      uploaded_by: membership.user.id,
    })
    .select("id")
    .single();

  if (dbError || !inserted) {
    // Best-effort: remove the orphan blob.
    await supabase.storage.from(BUCKET).remove([path]);
    return { ok: false, error: dbError?.message ?? "Could not record file." };
  }

  // Bump activity
  await supabase
    .from("deals")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", dealId);

  await logAudit({
    orgId: membership.org.id,
    action: "uploaded",
    entityType: "file",
    entityId: inserted.id,
    changes: { deal_id: dealId, filename: file.name, size_bytes: file.size },
  });

  // Fire-and-forget: extract text + embed if it's a PDF and Voyage is configured.
  // We don't await — the upload returns quickly and indexing happens in the
  // background. Errors are swallowed; users can re-trigger via a future re-index button.
  const isPdf = (file.type ?? "").includes("pdf") || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf && isVoyageConfigured()) {
    void indexPdfInBackground({
      orgId: membership.org.id,
      dealId,
      fileId: inserted.id,
      filename: file.name,
      storagePath: path,
    });
  }

  revalidatePath(`/deals/${dealId}`);
  return { ok: true };
}

export async function deleteDealFile(formData: FormData): Promise<Result> {
  const fileId = formData.get("file_id") as string | null;
  if (!fileId) return { ok: false, error: "Missing file id." };

  const supabase = await createClient();
  const { data: file } = await supabase
    .from("files")
    .select("id, deal_id, storage_path, filename, deals!inner(org_id)")
    .eq("id", fileId)
    .maybeSingle();

  if (!file) return { ok: false, error: "File not found." };

  await supabase.storage.from(BUCKET).remove([file.storage_path]);

  // Clean up any embeddings indexed from this file so retrieval doesn't return
  // chunks that point to nothing.
  await supabase.from("embeddings").delete().eq("source_type", "file").eq("source_id", fileId);

  const { error } = await supabase.from("files").delete().eq("id", fileId);
  if (error) return { ok: false, error: error.message };

  const orgId = (file as unknown as { deals: { org_id: string } }).deals?.org_id;
  if (orgId) {
    await logAudit({
      orgId,
      action: "removed_file",
      entityType: "file",
      entityId: fileId,
      changes: { deal_id: file.deal_id, filename: file.filename },
    });
  }

  revalidatePath(`/deals/${file.deal_id}`);
  return { ok: true };
}

/**
 * Background indexing job. Downloads the PDF, extracts text, chunks, embeds,
 * inserts into pgvector. Never throws — failures are logged but don't affect
 * the user-visible upload.
 */
async function indexPdfInBackground(params: {
  orgId: string;
  dealId: string;
  fileId: string;
  filename: string;
  storagePath: string;
}) {
  try {
    const admin = createAdminClient();
    const { data: blob, error } = await admin.storage.from(BUCKET).download(params.storagePath);
    if (error || !blob) {
      console.error(`[embed] download failed for ${params.fileId}:`, error?.message);
      return;
    }
    const buf = new Uint8Array(await blob.arrayBuffer());
    const { text, pageCount } = await extractPdfText(buf);
    if (!text || text.trim().length < 50) {
      console.warn(`[embed] no text extracted from ${params.filename}`);
      return;
    }
    const { chunkCount } = await ingestPdfText({
      orgId: params.orgId,
      dealId: params.dealId,
      fileId: params.fileId,
      filename: params.filename,
      text,
    });
    console.log(`[embed] indexed ${params.filename}: ${chunkCount} chunks from ${pageCount} pages`);
  } catch (err) {
    console.error(`[embed] background indexing failed:`, err);
  }
}

/**
 * Generate a short-lived signed URL so the browser can download a file
 * without ever touching the service-role key.
 */
export async function getSignedFileUrl(storagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(storagePath, 60 * 5);
  if (error || !data) return null;
  return data.signedUrl;
}
