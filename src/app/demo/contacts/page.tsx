"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";
import { DEMO_DEALS, getAllDemoContacts } from "@/lib/demo/data";

export default function DemoContactsPage() {
  const allContacts = useMemo(() => getAllDemoContacts(), []);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return allContacts;
    return allContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        (c.email?.toLowerCase().includes(trimmed) ?? false) ||
        (c.title?.toLowerCase().includes(trimmed) ?? false),
    );
  }, [allContacts, query]);

  const grouped = useMemo(() => {
    const groups = new Map<string, { representative: (typeof filtered)[0]; totalDeals: number }>();
    for (const c of filtered) {
      const key = c.email ? c.email.toLowerCase() : `name:${c.name.toLowerCase()}`;
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, { representative: c, totalDeals: 1 });
      } else {
        existing.totalDeals += 1;
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.representative.name.localeCompare(b.representative.name),
    );
  }, [filtered]);

  return (
    <div className="container mx-auto max-w-6xl px-8 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Contacts</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {grouped.length} {grouped.length === 1 ? "contact" : "contacts"}
            {query && ` matching “${query}”`}
          </p>
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, title…"
          className="w-full max-w-xs"
        />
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
          <p className="text-muted-foreground text-sm">{query ? "No matches." : "No contacts."}</p>
        </div>
      )}

      <p className="text-muted-foreground mt-6 text-xs">
        {DEMO_DEALS.length} demo deals · {allContacts.length} contact entries · grouped by email
      </p>
    </div>
  );
}
