import { createAdminClient } from "@/lib/supabase/admin";

import { deriveDealName, deriveDescription, type ParsedEmail } from "./parser";

const BUCKET = "deal-files";

interface IngestResult {
  ok: boolean;
  dealId?: string;
  orgId?: string;
  emailBody?: string;
  pdfAttachments?: Array<{ filename: string; base64: string }>;
  reason?: string;
}

/**
 * Top-level ingest pipeline:
 *   - Resolve the inbound address → org_id
 *   - Dedupe on Message-ID
 *   - Create deal + mail_item + contact
 *   - Upload attachments to Storage and record file rows
 *   - Schedule the AI assessment (caller decides sync vs after())
 */
export async function ingestEmail(parsed: ParsedEmail): Promise<IngestResult> {
  const supabase = createAdminClient();

  const inboundAddress = parsed.to.toLowerCase().trim();
  if (!inboundAddress) {
    return { ok: false, reason: "no_recipient" };
  }

  const { data: address } = await supabase
    .from("inbound_addresses")
    .select("id, org_id, is_active")
    .eq("address", inboundAddress)
    .eq("is_active", true)
    .maybeSingle();

  if (!address) {
    return { ok: false, reason: "address_not_found" };
  }

  const orgId = address.org_id as string;

  // Dedupe on RFC Message-ID — Postmark may retry on transient failures.
  if (parsed.messageId) {
    const { data: existing } = await supabase
      .from("mail_items")
      .select("id, deal_id")
      .eq("message_id", parsed.messageId)
      .maybeSingle();
    if (existing) {
      return { ok: true, dealId: existing.deal_id as string, reason: "duplicate" };
    }
  }

  const dealName = deriveDealName(parsed);
  const description = deriveDescription(parsed.bodyText);

  const { data: deal, error: dealError } = await supabase
    .from("deals")
    .insert({
      org_id: orgId,
      name: dealName,
      description,
      stage: "lead",
      status: "active",
    })
    .select("id")
    .single();

  if (dealError || !deal) {
    return { ok: false, reason: dealError?.message ?? "deal_insert_failed" };
  }
  const dealId = deal.id as string;

  // Archive the email body.
  await supabase.from("mail_items").insert({
    deal_id: dealId,
    message_id: parsed.messageId,
    from_address: parsed.from,
    to_addresses: parsed.toAddresses,
    cc_addresses: parsed.ccAddresses,
    subject: parsed.subject,
    body_html: parsed.bodyHtml,
    body_text: parsed.bodyText,
    received_at: parsed.receivedAt,
  });

  // Best-effort: create a contact for the sender.
  if (parsed.from) {
    await supabase.from("contacts").insert({
      org_id: orgId,
      deal_id: dealId,
      name: parsed.fromName ?? null,
      email: parsed.from,
    });
  }

  // Upload attachments.
  const pdfAttachments: Array<{ filename: string; base64: string }> = [];
  for (const att of parsed.attachments) {
    const safeName = att.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const random = crypto.randomUUID();
    const path = `${orgId}/${dealId}/${random}-${safeName}`;

    const buffer = Buffer.from(att.contentBase64, "base64");
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType: att.contentType, upsert: false });

    if (uploadError) continue;

    await supabase.from("files").insert({
      deal_id: dealId,
      storage_path: path,
      filename: att.name,
      mime_type: att.contentType,
      size_bytes: att.sizeBytes,
      uploaded_by: null,
    });

    if (att.contentType === "application/pdf") {
      pdfAttachments.push({ filename: att.name, base64: att.contentBase64 });
    }
  }

  // Hand the assessment context back so the caller can run it in after().
  return {
    ok: true,
    dealId,
    orgId,
    emailBody: parsed.bodyText || parsed.bodyHtml,
    pdfAttachments,
  };
}
