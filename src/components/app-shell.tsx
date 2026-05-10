"use client";

import { useState } from "react";
import Link from "next/link";
import { Inbox, Settings, LogOut, Menu, X, Users, CheckSquare, BarChart3 } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChatWidget } from "@/components/chat-widget";
import { CommandPalette } from "@/components/command-palette";
import { NotificationsBell } from "@/components/notifications-bell";
import { SearchButton } from "@/components/search-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import type { CurrentMembership } from "@/lib/data/membership";

interface AppShellProps {
  membership: CurrentMembership;
  children: React.ReactNode;
}

const NAV = [
  { href: "/deals", label: "Deals", icon: Inbox },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ membership, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-full">
      {/* Mobile top bar */}
      <header className="bg-background fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b px-4 md:hidden">
        <span className="text-base font-semibold tracking-tight">Caliber</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="size-5" />
        </Button>
      </header>

      {/* Sidebar (desktop static, mobile slide-in) */}
      <aside
        className={cn(
          "bg-sidebar text-sidebar-foreground border-sidebar-border flex w-64 shrink-0 flex-col border-r transition-transform",
          "md:relative md:translate-x-0",
          "fixed inset-y-0 left-0 z-40",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        <div className="border-sidebar-border flex items-center justify-between border-b px-6 py-5">
          <div className="min-w-0">
            <div className="text-sidebar-foreground text-base font-semibold tracking-tight">
              Caliber
            </div>
            <div className="text-sidebar-foreground/60 mt-0.5 truncate text-sm">
              {membership.org.name}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="hover:bg-sidebar-accent rounded p-1 md:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-3 pt-3">
          <SearchButton />
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-sidebar-border space-y-3 border-t p-4">
          <div className="flex items-center gap-2">
            <Avatar name={membership.displayName} email={membership.user.email} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">
                {membership.displayName ?? membership.user.email}
              </div>
              <div className="text-sidebar-foreground/60 truncate text-xs">
                {membership.user.email}
              </div>
            </div>
            <NotificationsBell userId={membership.user.id} />
            <ThemeToggle />
          </div>
          <form action={signOut}>
            <Button variant="outline" size="sm" type="submit" className="w-full justify-start">
              <LogOut className="size-4" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="bg-foreground/40 fixed inset-0 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <main className="min-w-0 flex-1 overflow-auto pt-14 md:pt-0">{children}</main>

      <CommandPalette />
      <ChatWidget />
    </div>
  );
}
