"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, Inbox, LogOut, Menu, X, Users, BarChart3, Settings } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DemoChatWidget } from "@/components/demo-chat-widget";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { DEMO_ORG, DEMO_USER } from "@/lib/demo/data";

const NAV = [
  { href: "/demo/deals", label: "Deals", icon: Inbox },
  { href: "/demo/contacts", label: "Contacts", icon: Users },
  { href: "/demo/activity", label: "Activity", icon: Activity },
  { href: "/demo/reports", label: "Reports", icon: BarChart3 },
  { href: "/demo/settings", label: "Settings", icon: Settings },
] as const;

export function DemoShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-full flex-col">
      <DemoBanner />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Mobile top bar */}
        <header className="bg-background fixed inset-x-0 top-9 z-30 flex h-14 items-center justify-between border-b px-4 md:hidden">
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

        <aside
          className={cn(
            "bg-sidebar text-sidebar-foreground border-sidebar-border flex w-64 shrink-0 flex-col border-r transition-transform",
            "md:relative md:inset-y-auto md:translate-x-0",
            "fixed inset-y-9 left-0 z-40",
            mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          )}
        >
          <div className="border-sidebar-border flex items-center justify-between border-b px-6 py-5">
            <div className="min-w-0">
              <div className="text-sidebar-foreground text-base font-semibold tracking-tight">
                Caliber
              </div>
              <div className="text-sidebar-foreground/60 mt-0.5 truncate text-sm">
                {DEMO_ORG.name}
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
              <Avatar name={DEMO_USER.displayName} email={DEMO_USER.email} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{DEMO_USER.displayName}</div>
                <div className="text-sidebar-foreground/60 truncate text-xs">{DEMO_USER.email}</div>
              </div>
              <ThemeToggle />
            </div>
            <Button variant="outline" size="sm" asChild className="w-full justify-start">
              <Link href="/">
                <LogOut className="size-4" />
                Exit demo
              </Link>
            </Button>
          </div>
        </aside>

        {mobileOpen && (
          <div
            className="bg-foreground/40 fixed inset-0 z-30 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
        )}

        <main className="min-w-0 flex-1 overflow-auto pt-14 md:pt-0">{children}</main>
      </div>

      <DemoChatWidget />
    </div>
  );
}

function DemoBanner() {
  return (
    <div className="bg-foreground text-background z-50 flex h-9 shrink-0 items-center justify-center gap-3 px-4 text-xs font-medium">
      <span>You&apos;re browsing Caliber in demo mode — read-only with sample data.</span>
      <Link href="/sign-up" className="underline-offset-2 hover:underline">
        Sign up free →
      </Link>
    </div>
  );
}
