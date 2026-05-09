/**
 * Parser for Postmark's inbound webhook payload.
 * Docs: https://postmarkapp.com/developer/user-guide/inbound/parse-an-email
 *
 * If we ever switch to Cloudflare Email Workers, replace this module with a
 * Cloudflare-format parser that returns the same `ParsedEmail` shape.
 */

export interface ParsedAttachment {
  name: string;
  contentType: string;
  contentBase64: string;
  sizeBytes: number;
}

export interface ParsedEmail {
  messageId: string | null;
  from: string;
  fromName: string | null;
  to: string;
  toAddresses: string[];
  ccAddresses: string[];
  subject: string;
  bodyText: string;
  bodyHtml: string;
  receivedAt: string;
  attachments: ParsedAttachment[];
}

interface PostmarkInboundPayload {
  MessageID?: string;
  From?: string;
  FromName?: string;
  FromFull?: { Email?: string; Name?: string };
  To?: string;
  ToFull?: Array<{ Email?: string }>;
  Cc?: string;
  CcFull?: Array<{ Email?: string }>;
  OriginalRecipient?: string;
  Subject?: string;
  TextBody?: string;
  HtmlBody?: string;
  Date?: string;
  Attachments?: Array<{
    Name?: string;
    Content?: string;
    ContentType?: string;
    ContentLength?: number;
  }>;
}

/**
 * Strip "RE:" / "FW:" / "Fwd:" prefixes (case-insensitive, repeating) so the
 * resulting deal name reads cleanly. "Re: Fw: Pitch — Acme" → "Pitch — Acme".
 */
export function cleanSubject(raw: string): string {
  let s = raw.trim();
  for (let i = 0; i < 5; i++) {
    const next = s.replace(/^(re|fw|fwd|aw|wg)\s*[:\-]\s*/i, "");
    if (next === s) break;
    s = next;
  }
  return s.trim();
}

export function parsePostmarkPayload(raw: unknown): ParsedEmail {
  const p = raw as PostmarkInboundPayload;

  const fromAddress = p.FromFull?.Email ?? p.From ?? "";
  const fromName = p.FromFull?.Name ?? p.FromName ?? null;

  const to = p.OriginalRecipient ?? p.ToFull?.[0]?.Email ?? p.To ?? "";

  const toAddresses = (p.ToFull ?? []).map((t) => t.Email).filter((e): e is string => Boolean(e));

  const ccAddresses = (p.CcFull ?? []).map((c) => c.Email).filter((e): e is string => Boolean(e));

  const attachments: ParsedAttachment[] = (p.Attachments ?? [])
    .filter((a) => a.Name && a.Content)
    .map((a) => ({
      name: a.Name as string,
      contentType: a.ContentType ?? "application/octet-stream",
      contentBase64: a.Content as string,
      sizeBytes: a.ContentLength ?? 0,
    }));

  return {
    messageId: p.MessageID ?? null,
    from: fromAddress,
    fromName,
    to,
    toAddresses,
    ccAddresses,
    subject: p.Subject ?? "",
    bodyText: p.TextBody ?? "",
    bodyHtml: p.HtmlBody ?? "",
    receivedAt: p.Date ? new Date(p.Date).toISOString() : new Date().toISOString(),
    attachments,
  };
}
