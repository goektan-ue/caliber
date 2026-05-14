import Link from "next/link";

import { getCurrentMembership } from "@/lib/data/membership";

const TABS = [
  { href: "/settings/profile", label: "Profile", adminOnly: false },
  { href: "/settings/organization", label: "Organization", adminOnly: false },
  { href: "/settings/members", label: "Members", adminOnly: false },
  { href: "/settings/funds", label: "Funds", adminOnly: false },
  { href: "/settings/import", label: "Import", adminOnly: true },
  { href: "/settings/custom-fields", label: "Custom fields", adminOnly: true },
  { href: "/settings/ai", label: "AI", adminOnly: true },
  { href: "/settings/integrations", label: "Integrations", adminOnly: true },
  { href: "/settings/audit", label: "Audit log", adminOnly: true },
  { href: "/settings/recycle-bin", label: "Recycle bin", adminOnly: false },
  { href: "/settings/legal", label: "Legal", adminOnly: false },
] as const;

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const membership = await getCurrentMembership();
  const isAdmin = membership?.role === "admin";

  return (
    <div className="container mx-auto max-w-5xl px-8 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      </header>

      <div className="grid gap-10 md:grid-cols-[200px_1fr]">
        <nav className="space-y-1">
          {TABS.filter((t) => !t.adminOnly || isAdmin).map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="text-foreground/70 hover:bg-accent hover:text-foreground block rounded-md px-3 py-2 text-sm font-medium transition-colors"
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <div>{children}</div>
      </div>
    </div>
  );
}
