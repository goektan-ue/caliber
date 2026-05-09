import { after } from "next/server";

import { ingestEmail } from "@/lib/email/ingest";
import { parsePostmarkPayload } from "@/lib/email/parser";
import { runAssessment } from "@/lib/ai/assessment";

/**
 * Inbound email webhook.
 *
 * Currently expects Postmark's "Inbound Parse" payload format. To swap in
 * Cloudflare Email Workers later, replace parsePostmarkPayload with a
 * Cloudflare-shaped parser that returns the same ParsedEmail object.
 *
 * Auth: shared secret in the `?secret=` query param. Matches a private env
 * var so a stray crawler can't post fake deals into your pipeline.
 *
 * Flow: ingest synchronously (deal + storage), schedule the AI assessment
 * via after() so the webhook responds in <1s while Anthropic does its thing
 * in the background.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret");
  const expected = process.env.INBOUND_WEBHOOK_SECRET;

  if (!expected) {
    return new Response("Webhook secret not configured.", { status: 500 });
  }
  if (secret !== expected) {
    return new Response("Unauthorized.", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response("Invalid JSON.", { status: 400 });
  }

  const parsed = parsePostmarkPayload(payload);
  const result = await ingestEmail(parsed);

  if (!result.ok || !result.dealId || !result.orgId) {
    return new Response(`Ingest failed: ${result.reason ?? "unknown"}`, { status: 422 });
  }

  const { orgId, dealId, emailBody = "", pdfAttachments = [] } = result;

  after(async () => {
    await runAssessment({ orgId, dealId, emailBody, pdfAttachments });
  });

  return Response.json({ ok: true, dealId });
}
