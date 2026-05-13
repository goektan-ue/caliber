import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mail, MessageSquare, Briefcase, Globe } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StageBadge } from "@/components/ui/stage-badge";
import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";
import { type Stage } from "@/lib/constants/stages";
import { formatDate, relativeTime } from "@/lib/utils/date";

import { ContactActions } from "./contact-actions";
import { ContactNotesSection } from "./contact-notes-section";

interface ContactRow {
  id: string;
  org_id: string;
  name: string;
  email: string | null;
  title: string | null;
  linkedin_url: string | null;
  role: string | null;
  deal_id: string | null;
  created_at: string;
}

interface InstanceRow {
  id: string;
  deal_id: string | null;
  title: string | null;
  role: string | null;
  deals:
    | { id: string; name: string; stage: Stage }
    | { id: string; name: string; stage: Stage }[]
    | null;
}

interface MailRow {
  id: string;
  deal_id: string;
  subject: string | null;
  from_address: string | null;
  to_addresses: string[] | null;
  cc_addresses: string[] | null;
  body_text: string | null;
  received_at: string;
  deals: { id: string; name: string } | { id: string; name: string }[] | null;
}

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const membership = await getCurrentMembership();
  if (!membership) notFound();

  const supabase = await createClient();

  const { data: contact } = await supabase
    .from("contacts")
    .select("id, org_id, name, email, title, linkedin_url, role, deal_id, created_at")
    .eq("id", id)
    .maybeSingle<ContactRow>();

  if (!contact || contact.org_id !== membership.org.id) {
    notFound();
  }

  // Load notes for this contact, plus org members for author name lookup.
  const [{ data: rawNotes }, { data: rawMembers }] = await Promise.all([
    supabase
      .from("contact_notes")
      .select("id, author_id, body_md, created_at")
      .eq("contact_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase.rpc("list_org_members", { p_org_id: membership.org.id }),
  ]);

  const notes = (rawNotes ?? []) as Array<{
    id: string;
    author_id: string | null;
    body_md: string;
    created_at: string;
  }>;

  const userLookup: Record<string, { displayName: string | null; email: string }> = {};
  for (const m of (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>) {
    userLookup[m.user_id] = { displayName: m.display_name, email: m.email };
  }

  // Find every other contact row in the org with the same email — that's how
  // we treat "the same person across multiple deals" without a separate
  // unified contacts table (yet).
  let instances: InstanceRow[] = [];
  let mails: MailRow[] = [];
  if (contact.email) {
    const [{ data: rawInstances }, fromRes, toRes, ccRes] = await Promise.all([
      supabase
        .from("contacts")
        .select("id, deal_id, title, role, deals!inner(id, name, stage, org_id)")
        .eq("org_id", membership.org.id)
        .ilike("email", contact.email),
      supabase
        .from("mail_items")
        .select(
          "id, deal_id, subject, from_address, to_addresses, cc_addresses, body_text, received_at, deals!inner(id, name, org_id)",
        )
        .eq("deals.org_id", membership.org.id)
        .ilike("from_address", contact.email)
        .order("received_at", { ascending: false }),
      supabase
        .from("mail_items")
        .select(
          "id, deal_id, subject, from_address, to_addresses, cc_addresses, body_text, received_at, deals!inner(id, name, org_id)",
        )
        .eq("deals.org_id", membership.org.id)
        .contains("to_addresses", [contact.email])
        .order("received_at", { ascending: false }),
      supabase
        .from("mail_items")
        .select(
          "id, deal_id, subject, from_address, to_addresses, cc_addresses, body_text, received_at, deals!inner(id, name, org_id)",
        )
        .eq("deals.org_id", membership.org.id)
        .contains("cc_addresses", [contact.email])
        .order("received_at", { ascending: false }),
    ]);

    instances = (rawInstances ?? []) as InstanceRow[];

    const merged = new Map<string, MailRow>();
    for (const row of [
      ...((fromRes.data ?? []) as MailRow[]),
      ...((toRes.data ?? []) as MailRow[]),
      ...((ccRes.data ?? []) as MailRow[]),
    ]) {
      merged.set(row.id, row);
    }
    mails = Array.from(merged.values()).sort(
      (a, b) => new Date(b.received_at).getTime() - new Date(a.received_at).getTime(),
    );
  } else {
    // No email — just include the deal this single contact row is linked to.
    if (contact.deal_id) {
      const { data: rawInstances } = await supabase
        .from("contacts")
        .select("id, deal_id, title, role, deals!inner(id, name, stage, org_id)")
        .eq("id", contact.id);
      instances = (rawInstances ?? []) as InstanceRow[];
    }
  }

  const linkedDeals = instances
    .map((i) => {
      const deal = Array.isArray(i.deals) ? i.deals[0] : i.deals;
      if (!deal) return null;
      return { id: deal.id, name: deal.name, stage: deal.stage as Stage, role: i.role };
    })
    .filter(
      (d): d is { id: string; name: string; stage: Stage; role: string | null } => d !== null,
    );

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <Link
        href="/contacts"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-3.5" />
        Back to contacts
      </Link>

      <header className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-5">
          <Avatar name={contact.name} email={contact.email ?? ""} size="lg" />
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight">{contact.name}</h1>
            <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 text-sm">
              {contact.role && (
                <span className="text-foreground">
                  {CONTACT_ROLE_LABEL[contact.role as ContactRole]}
                </span>
              )}
              {contact.title && <span>· {contact.title}</span>}
            </div>
          </div>
        </div>
        <ContactActions
          contact={{
            id: contact.id,
            deal_id: contact.deal_id,
            name: contact.name,
            email: contact.email,
            title: contact.title,
            linkedin_url: contact.linkedin_url,
            role: contact.role as ContactRole | null,
          }}
        />
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-6">
          <ProfileCard contact={contact} />
          <StatsCard
            dealCount={linkedDeals.length}
            mailCount={mails.length}
            firstSeen={contact.created_at}
          />
        </aside>

        <div className="space-y-12">
          <DealsSection deals={linkedDeals} />
          <ContactNotesSection
            contactId={contact.id}
            currentUserId={membership.user.id}
            notes={notes}
            userLookup={userLookup}
          />
          <MailsSection mails={mails} contactEmail={contact.email} />
        </div>
      </div>
    </div>
  );
}

function ProfileCard({ contact }: { contact: ContactRow }) {
  return (
    <section>
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Profile
      </h2>
      <dl className="mt-3 space-y-3 text-sm">
        {contact.email && (
          <div>
            <dt className="text-muted-foreground text-xs">Email</dt>
            <dd className="mt-0.5">
              <a
                href={`mailto:${contact.email}`}
                className="hover:text-foreground inline-flex items-center gap-1.5 break-all"
              >
                <Mail className="text-muted-foreground size-3.5" />
                {contact.email}
              </a>
            </dd>
          </div>
        )}
        {contact.linkedin_url && (
          <div>
            <dt className="text-muted-foreground text-xs">LinkedIn</dt>
            <dd className="mt-0.5">
              <a
                href={contact.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground inline-flex items-center gap-1.5"
              >
                <Globe className="text-muted-foreground size-3.5" />
                LinkedIn profile
                <ExternalLink className="size-3" />
              </a>
            </dd>
          </div>
        )}
        {contact.title && (
          <div>
            <dt className="text-muted-foreground text-xs">Title</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1.5">
              <Briefcase className="text-muted-foreground size-3.5" />
              {contact.title}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function StatsCard({
  dealCount,
  mailCount,
  firstSeen,
}: {
  dealCount: number;
  mailCount: number;
  firstSeen: string;
}) {
  return (
    <section>
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Activity
      </h2>
      <dl className="mt-3 space-y-3 text-sm">
        <div>
          <dt className="text-muted-foreground text-xs">Linked deals</dt>
          <dd className="mt-0.5 text-base font-medium">{dealCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Email threads</dt>
          <dd className="mt-0.5 text-base font-medium">{mailCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">First seen</dt>
          <dd className="mt-0.5">{formatDate(firstSeen)}</dd>
        </div>
      </dl>
    </section>
  );
}

function DealsSection({
  deals,
}: {
  deals: Array<{ id: string; name: string; stage: Stage; role: string | null }>;
}) {
  return (
    <section>
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        On these deals
      </h2>
      {deals.length > 0 ? (
        <div className="mt-3 space-y-2">
          {deals.map((deal) => (
            <Link
              key={deal.id}
              href={`/deals/${deal.id}`}
              className="bg-card hover:border-foreground/30 flex items-center justify-between rounded-lg border p-4 transition-colors"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{deal.name}</div>
                {deal.role && (
                  <div className="text-muted-foreground mt-0.5 text-xs">
                    {CONTACT_ROLE_LABEL[deal.role as ContactRole]}
                  </div>
                )}
              </div>
              <StageBadge stage={deal.stage} />
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground mt-3 text-sm">No deal links yet for this contact.</p>
      )}
    </section>
  );
}

function MailsSection({ mails, contactEmail }: { mails: MailRow[]; contactEmail: string | null }) {
  return (
    <section>
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        Email history
      </h2>
      {mails.length > 0 ? (
        <div className="mt-3 space-y-3">
          {mails.map((m) => {
            const deal = Array.isArray(m.deals) ? m.deals[0] : m.deals;
            const isFromContact =
              contactEmail && m.from_address?.toLowerCase() === contactEmail.toLowerCase();
            const inCc =
              contactEmail &&
              (m.cc_addresses ?? []).some((c) => c.toLowerCase() === contactEmail.toLowerCase());
            const direction = isFromContact ? "Sent" : inCc ? "CC'd" : "Received";
            const snippet = (m.body_text ?? "").replace(/\s+/g, " ").trim().slice(0, 220);

            return (
              <article key={m.id} className="bg-card rounded-lg border p-4">
                <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-medium">{m.subject || "(no subject)"}</span>
                  <span className="text-muted-foreground">{relativeTime(m.received_at)}</span>
                  <Badge variant="muted">{direction}</Badge>
                  {deal && (
                    <Link
                      href={`/deals/${deal.id}`}
                      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                    >
                      ↗ {deal.name}
                    </Link>
                  )}
                </header>
                <div className="text-muted-foreground mt-2 text-xs">
                  {isFromContact ? (
                    <>To: {m.to_addresses?.join(", ") || "—"}</>
                  ) : (
                    <>From: {m.from_address || "—"}</>
                  )}
                </div>
                {snippet && (
                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                    {snippet}
                    {snippet.length === 220 && "…"}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="text-muted-foreground mt-3 flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center text-sm">
          <MessageSquare className="text-muted-foreground/60 size-5" />
          <p>No emails archived for this contact yet.</p>
          {contactEmail && (
            <p className="text-xs">
              Forward or CC any pitch to your inbound address — anything from / to{" "}
              <span className="font-mono">{contactEmail}</span> will land here.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
