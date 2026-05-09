import Link from "next/link";
import { Inbox, Settings, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChatWidget } from "@/components/chat-widget";
import { signOut } from "@/lib/actions/auth";
import type { CurrentMembership } from "@/lib/data/membership";

interface AppShellProps {
  membership: CurrentMembership;
  children: React.ReactNode;
}

const NAV = [
  { href: "/deals", label: "Deals", icon: Inbox },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ membership, children }: AppShellProps) {
  return (
    <div className="flex min-h-full">
      <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border flex w-64 flex-col border-r">
        <div className="border-sidebar-border border-b px-6 py-5">
          <div className="text-sidebar-foreground text-base font-semibold tracking-tight">
            Caliber
          </div>
          <div className="text-sidebar-foreground/60 mt-0.5 truncate text-sm">
            {membership.org.name}
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-sidebar-border space-y-3 border-t p-4">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">
              {membership.displayName ?? membership.user.email}
            </div>
            <div className="text-sidebar-foreground/60 truncate text-xs">
              {membership.user.email}
            </div>
          </div>
          <form action={signOut}>
            <Button variant="outline" size="sm" type="submit" className="w-full justify-start">
              <LogOut className="size-4" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>

      <ChatWidget />
    </div>
  );
}
