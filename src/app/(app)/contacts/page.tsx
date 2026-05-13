import Link from "next/link";
import { Users } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";

const PAGE_SIZE = 60;

interface ContactRow {
  id: string;
  name: string;
  email: string | null;
  title: string | null;
  role: string | null;
  deal_id: string | null;
  created_at: string;
}

interface GroupedContact {
  representative: ContactRow;
  totalDeals: number;
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  let req = supabase
    .from("contacts")
    .select("id, name, email, title, role, deal_id, created_at", { count: "exact" })
    .eq("org_id", membership.org.id)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (query) {
    req = req.or(`name.ilike.%${query}%,email.ilike.%${query}%,title.ilike.%${query}%`);
  }

  const { data: rawContacts, count: filteredCount } = await req;
  const contacts = (rawContacts ?? []) as ContactRow[];
  const total = filteredCount ?? 0;

  // Group by email (or name if missing).
  const groups = new Map<string, GroupedContact>();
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
    <div className="container mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Contacts</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {total.toLocaleString()} {total === 1 ? "contact" : "contacts"}
            {query && ` matching “${query}”`}
          </p>
        </div>
        <form className="w-full max-w-xs">
          <Input name="q" defaultValue={query} placeholder="Search by name, email, title…" />
        </form>
      </header>

      {grouped.length > 0 ? (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grouped.map(({ representative, totalDeals }) => (
              <Link
                key={representative.id}
                href={`/contacts/${representative.id}`}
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
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            hrefForPage={(p) => {
              const sp = new URLSearchParams();
              if (query) sp.set("q", query);
              if (p > 1) sp.set("page", String(p));
              const qs = sp.toString();
              return qs ? `/contacts?${qs}` : "/contacts";
            }}
          />
        </>
      ) : (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-lg border border-dashed py-16 text-center">
          <div className="bg-secondary text-secondary-foreground flex size-12 items-center justify-center rounded-full">
            <Users className="size-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold">{query ? "No matches" : "No contacts yet"}</h3>
            <p className="text-muted-foreground max-w-sm text-sm">
              {query
                ? "Try a different search term."
                : "Founders, advisors, and investors land here automatically as they show up in deal emails — or add them manually from a deal page."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
