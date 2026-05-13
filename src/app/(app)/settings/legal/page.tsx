import { ExternalLink } from "lucide-react";

export default function LegalPage() {
  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Legal &amp; compliance</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Reference information for your firm&apos;s internal compliance review. Caliber is hosted
          and operated by your firm; this page lists the third-party subprocessors that handle deal
          data on your behalf.
        </p>
      </header>

      <section>
        <h2 className="text-base font-semibold">Subprocessors</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Third-party services that process firm data. All are GDPR-compliant and offer DPAs.
        </p>
        <div className="mt-4 overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr className="text-muted-foreground text-left text-xs tracking-wider uppercase">
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Purpose</th>
                <th className="px-4 py-3 font-medium">Region</th>
                <th className="px-4 py-3 font-medium">DPA</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <Sub
                name="Supabase"
                purpose="Database, auth, file storage"
                region="EU (configurable)"
                href="https://supabase.com/legal/dpa"
              />
              <Sub
                name="Vercel"
                purpose="Application hosting"
                region="EU available"
                href="https://vercel.com/legal/dpa"
              />
              <Sub
                name="Anthropic"
                purpose="AI assessments + chat (BYOK)"
                region="US"
                href="https://www.anthropic.com/legal/dpa"
              />
              <Sub
                name="Voyage AI"
                purpose="Document embeddings"
                region="US"
                href="https://www.voyageai.com/privacy"
              />
              <Sub
                name="Postmark"
                purpose="Inbound email parsing (optional)"
                region="US"
                href="https://postmarkapp.com/dpa"
              />
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-base font-semibold">Data processing</h2>
        <ul className="text-muted-foreground mt-3 list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <strong className="text-foreground">Storage:</strong> Deal data lives in your
            firm&apos;s dedicated Supabase Postgres database. Pitch deck PDFs are encrypted at rest
            in Supabase Storage.
          </li>
          <li>
            <strong className="text-foreground">AI processing:</strong> When a partner runs an AI
            memo or chat query, deal context is sent to Anthropic under your firm&apos;s BYOK API
            key. Anthropic does not retain this data for model training under their commercial API
            terms.
          </li>
          <li>
            <strong className="text-foreground">Embeddings:</strong> Pitch deck text is chunked and
            embedded via Voyage AI for semantic search. Embeddings are 1024-dimensional vectors —
            not reversible back to source text.
          </li>
          <li>
            <strong className="text-foreground">Audit log:</strong> Every state-changing action is
            recorded in an append-only audit log retained for the lifetime of the org.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-base font-semibold">Your rights (GDPR)</h2>
        <ul className="text-muted-foreground mt-3 list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <strong className="text-foreground">Data export:</strong> Download a JSON copy of all
            data you have authored in this firm from{" "}
            <a href="/settings/profile" className="text-foreground underline">
              your profile settings
            </a>
            .
          </li>
          <li>
            <strong className="text-foreground">Erasure:</strong> Org admins can permanently remove
            a member and anonymise their authored content from{" "}
            <a href="/settings/members" className="text-foreground underline">
              the members page
            </a>
            . The audit log entry of the removal is retained as a forensic record without PII.
          </li>
          <li>
            <strong className="text-foreground">Data residency:</strong> The Supabase project for
            this deployment is hosted in the EU region selected at setup. Confirm with your
            administrator.
          </li>
        </ul>
      </section>
    </div>
  );
}

function Sub({
  name,
  purpose,
  region,
  href,
}: {
  name: string;
  purpose: string;
  region: string;
  href: string;
}) {
  return (
    <tr className="hover:bg-muted/20 transition-colors">
      <td className="px-4 py-3 font-medium">{name}</td>
      <td className="text-muted-foreground px-4 py-3 text-sm">{purpose}</td>
      <td className="text-muted-foreground px-4 py-3 text-sm">{region}</td>
      <td className="px-4 py-3 text-sm">
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="hover:text-foreground inline-flex items-center gap-1 underline"
        >
          DPA <ExternalLink className="size-3" />
        </a>
      </td>
    </tr>
  );
}
