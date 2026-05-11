import Link from "next/link";
import { Users } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";
import { DEMO_DEALS, getAllDemoContacts } from "@/lib/demo/data";

export default function DemoContactsPage() {
  const contacts = getAllDemoContacts();

  // Dedupe by email (or name) — same logic as the real /contacts page.
  const groups = new Map<string, { representative: (typeof contacts)[0]; totalDeals: number }>();
  for (const c of contacts) {
    const key = c.email ? c.email.toLowerCase() : `name:${c.name.toLowerCase()}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, { representative: c, totalDeals: 1 });
    } else {
      existing.totalDeals += 1;
    }
  }
  const grouped = Array.from(groups.values()).sort((a, b) =>
    a.representative.name.localeCompare(b.representative.name),
  );

  return (
    <div className="container mx-auto max-w-6xl px-8 py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Contacts</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {grouped.length} contacts across your pipeline
        </p>
      </header>

      {grouped.length > 0 ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {grouped.map(({ representative, totalDeals }) => (
            <Link
              key={representative.id}
              href={`/demo/contacts/${representative.id}`}
              className="bg-card hover:border-foreground/30 group flex items-start gap-3 rounded-lg border p-4 transition-colors"
            >
              <Avatar name={representative.name} email={representative.email ?? ""} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{representative.name}</div>
                {representative.title && (
                  <div className="text-muted-foreground truncate text-xs">
                    {representative.title}
                  </div>
                )}
                <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                  {representative.role && (
                    <span className="text-foreground">
                      {CONTACT_ROLE_LABEL[representative.role as ContactRole]}
                    </span>
                  )}
                  {representative.email && (
                    <span className="truncate">· {representative.email}</span>
                  )}
                </div>
                <div className="text-muted-foreground mt-2 text-xs">
                  Linked to {totalDeals} {totalDeals === 1 ? "deal" : "deals"}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center">
          <Users className="text-muted-foreground/60 size-6" />
          <p className="text-muted-foreground text-sm">No contacts.</p>
        </div>
      )}

      <p className="text-muted-foreground mt-6 text-xs">
        {DEMO_DEALS.length} demo deals · {contacts.length} contact entries · grouped by email
      </p>
    </div>
  );
}
