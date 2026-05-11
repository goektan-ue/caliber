import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, ExternalLink, Globe, Mail } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { StageBadge } from "@/components/ui/stage-badge";
import { CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";
import { type Stage } from "@/lib/constants/stages";
import { DEMO_DEALS, getAllDemoContacts, getDemoContact } from "@/lib/demo/data";

export default async function DemoContactDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const contact = getDemoContact(id);
  if (!contact) notFound();

  // Find all instances of this person (matched by email) and their deals.
  const allContacts = getAllDemoContacts();
  const instances = contact.email
    ? allContacts.filter((c) => c.email?.toLowerCase() === contact.email!.toLowerCase())
    : [contact];

  const linkedDeals = instances
    .map((i) => {
      const deal = DEMO_DEALS.find((d) => d.id === i.deal_id);
      if (!deal) return null;
      return {
        id: deal.id,
        name: deal.name,
        stage: deal.stage as Stage,
        role: i.role,
      };
    })
    .filter(
      (d): d is { id: string; name: string; stage: Stage; role: ContactRole | null } => d !== null,
    );

  // Find mails where this email appears.
  const mails = contact.email
    ? DEMO_DEALS.flatMap((d) => d.mails).filter(
        (m) =>
          m.from_address.toLowerCase() === contact.email!.toLowerCase() ||
          m.to_addresses.some((a) => a.toLowerCase() === contact.email!.toLowerCase()) ||
          m.cc_addresses.some((a) => a.toLowerCase() === contact.email!.toLowerCase()),
      )
    : [];

  return (
    <div className="container mx-auto max-w-5xl px-8 py-10">
      <Link
        href="/demo/contacts"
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
                <span className="text-foreground">{CONTACT_ROLE_LABEL[contact.role]}</span>
              )}
              {contact.title && <span>· {contact.title}</span>}
            </div>
          </div>
        </div>
        <p className="text-muted-foreground text-xs italic">
          Edit, delete, and notes available after sign-up.
        </p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-6">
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

          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Activity
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground text-xs">Linked deals</dt>
                <dd className="mt-0.5 text-base font-medium">{linkedDeals.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Email threads</dt>
                <dd className="mt-0.5 text-base font-medium">{mails.length}</dd>
              </div>
            </dl>
          </section>
        </aside>

        <div className="space-y-12">
          <section>
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              On these deals
            </h2>
            {linkedDeals.length > 0 ? (
              <div className="mt-3 space-y-2">
                {linkedDeals.map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/demo/deals/${deal.id}`}
                    className="bg-card hover:border-foreground/30 flex items-center justify-between rounded-lg border p-4 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{deal.name}</div>
                      {deal.role && (
                        <div className="text-muted-foreground mt-0.5 text-xs">
                          {CONTACT_ROLE_LABEL[deal.role]}
                        </div>
                      )}
                    </div>
                    <StageBadge stage={deal.stage} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground mt-3 text-sm">No deal links.</p>
            )}
          </section>

          {mails.length > 0 && (
            <section>
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Email history
              </h2>
              <div className="mt-3 space-y-3">
                {mails.map((m) => {
                  const deal = DEMO_DEALS.find((d) => d.id === m.deal_id);
                  return (
                    <article key={m.id} className="bg-card rounded-lg border p-4">
                      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="font-medium">{m.subject}</span>
                        {deal && (
                          <Link
                            href={`/demo/deals/${deal.id}`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            ↗ {deal.name}
                          </Link>
                        )}
                      </header>
                      <div className="text-muted-foreground mt-2 text-xs">
                        From: {m.from_address}
                      </div>
                      <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                        {m.body_text.slice(0, 220)}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
