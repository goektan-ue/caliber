import Link from "next/link";
import { Mail, Sparkles, ShieldCheck, Inbox, Bot } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />

      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <CTA />
      </main>

      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Caliber
        </Link>
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/sign-up">Get started</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Pre-MVP — under active construction
        </span>
        <h1 className="mt-8 text-5xl font-semibold tracking-tight text-balance sm:text-6xl">
          AI-first dealflow for VCs and PE firms
        </h1>
        <p className="text-muted-foreground mt-6 text-lg leading-relaxed text-balance sm:text-xl">
          Forward a pitch email — get a deal in your pipeline with files, the email archived, and a
          two-paragraph AI assessment ready to read.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/sign-up">Get started</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </div>

      <ProductPreview />
    </section>
  );
}

function ProductPreview() {
  return (
    <div className="mx-auto mt-16 max-w-4xl">
      <div className="bg-card overflow-hidden rounded-2xl border shadow-2xl">
        <div className="bg-muted/40 flex items-center gap-1.5 border-b px-4 py-3">
          <span className="bg-foreground/15 size-3 rounded-full" />
          <span className="bg-foreground/15 size-3 rounded-full" />
          <span className="bg-foreground/15 size-3 rounded-full" />
        </div>
        <div className="grid grid-cols-[200px_1fr]">
          <div className="bg-sidebar border-r p-4">
            <div className="text-sidebar-foreground/60 text-xs font-semibold tracking-wider uppercase">
              Pipeline
            </div>
            <div className="mt-3 space-y-1.5">
              <SidebarItem label="Lead" count={12} active />
              <SidebarItem label="Qualified" count={5} />
              <SidebarItem label="Due Diligence" count={3} />
              <SidebarItem label="Negotiating" count={1} />
              <SidebarItem label="Portfolio" count={8} />
            </div>
          </div>
          <div className="space-y-1 p-4">
            <PreviewDealRow name="Solstice Therapeutics" stage="Lead" tag="Bio" />
            <PreviewDealRow name="Nodal AI" stage="Lead" tag="ML/Infra" />
            <PreviewDealRow name="Halo Robotics" stage="Lead" tag="Hardware" />
            <PreviewDealRow name="Cypher Health" stage="Lead" tag="Health" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarItem({ label, count, active }: { label: string; count: number; active?: boolean }) {
  return (
    <div
      className={
        "flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs " +
        (active ? "bg-foreground text-background font-medium" : "text-sidebar-foreground/80")
      }
    >
      <span>{label}</span>
      <span className="opacity-70">{count}</span>
    </div>
  );
}

function PreviewDealRow({ name, stage, tag }: { name: string; stage: string; tag: string }) {
  return (
    <div className="hover:bg-muted/40 flex items-center justify-between rounded-md px-3 py-2.5 text-sm">
      <div className="font-medium">{name}</div>
      <div className="flex items-center gap-3 text-xs">
        <span className="bg-secondary text-secondary-foreground rounded px-2 py-0.5">{tag}</span>
        <span className="text-muted-foreground">{stage}</span>
      </div>
    </div>
  );
}

function Features() {
  const items = [
    {
      icon: Mail,
      title: "Email-in",
      description:
        "Forward or CC any pitch to your org's inbound address. Subject becomes the deal name. Attachments land in storage. The body is archived for the audit trail.",
    },
    {
      icon: Sparkles,
      title: "Real AI assessments",
      description:
        "Bring your own Anthropic key. Each new deal gets a two-paragraph evaluation against your written thesis — no token middleman, no margin tax.",
    },
    {
      icon: ShieldCheck,
      title: "Built for teams",
      description:
        "Multi-tenant from day one. Row-level security keeps every firm's deals invisible to others. Invite teammates by email; they set a password and they're in.",
    },
  ];

  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            A dealflow tool, not a CRM
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Anchored to deals. Allergic to feature creep. Each part exists to move a deal forward,
            or it doesn&apos;t exist.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {items.map(({ icon: Icon, title, description }) => (
            <div key={title} className="space-y-3">
              <div className="bg-secondary text-secondary-foreground inline-flex size-10 items-center justify-center rounded-lg">
                <Icon className="size-5" />
              </div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: Inbox,
      title: "Forward an email",
      description:
        "CC your org's Caliber address on any inbound pitch. The deal appears in your pipeline within seconds, with attachments saved and the original message archived.",
    },
    {
      icon: Bot,
      title: "Read the AI take",
      description:
        "A two-paragraph assessment lands as the first comment. It compares the deal against your firm's written thesis, flags risks, and recommends Pass / Hold / Take a meeting.",
    },
    {
      icon: ShieldCheck,
      title: "Move it through the pipeline",
      description:
        "Manually advance stages, comment, attach term sheets, assign owners. The work that needs human judgment stays human; the rest is taken care of.",
    },
  ];

  return (
    <section className="bg-muted/30 border-t">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Three steps from inbox to investment decision.
          </p>
        </div>

        <ol className="mx-auto mt-16 max-w-3xl space-y-8">
          {steps.map(({ icon: Icon, title, description }, i) => (
            <li key={title} className="flex gap-5">
              <div className="bg-foreground text-background flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                {i + 1}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <Icon className="text-muted-foreground size-4" />
                </div>
                <p className="text-muted-foreground mt-1 leading-relaxed">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready to clear your inbox?
        </h2>
        <p className="text-muted-foreground mt-4 text-lg">
          Sign up, set up your firm, and forward your first deal in under five minutes.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/sign-up">Create your account</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-6 text-sm">
        <span className="font-semibold tracking-tight">Caliber</span>
        <span>Built with Next.js, Supabase, and Anthropic.</span>
      </div>
    </footer>
  );
}
