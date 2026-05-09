import Link from "next/link";
import {
  ArrowRight,
  Bot,
  FileText,
  Inbox,
  Lock,
  Mail,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Wallet,
  Workflow,
} from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />

      <main className="flex-1">
        <Hero />
        <MagicMoment />
        <Features />
        <HowItWorks />
        <Positioning />
        <FinalCTA />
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
        <nav className="flex items-center gap-1">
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

// -----------------------------------------------------------------------------

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 md:pt-32 md:pb-24">
      <div className="mx-auto max-w-3xl text-center">
        <span className="text-muted-foreground inline-block text-xs font-medium tracking-[0.2em] uppercase">
          Inbox-native dealflow
        </span>
        <h1 className="mt-6 text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl md:text-7xl">
          Caliber reads the deck.
          <span className="text-muted-foreground block sm:inline"> You make the call.</span>
        </h1>
        <p className="text-muted-foreground mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-balance sm:text-xl">
          Forward any pitch email. Caliber turns it into a structured deal — with the deck saved,
          the sender filed, and a two-paragraph assessment scored against your firm&apos;s thesis.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/sign-up">
              Get started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="#how-it-works">See how it works</Link>
          </Button>
        </div>
        <p className="text-muted-foreground mt-6 text-sm">
          Free to use · Bring your own Anthropic key · No credit card required
        </p>
      </div>

      <ProductPreview />
    </section>
  );
}

function ProductPreview() {
  const deals = [
    { name: "Solstice Therapeutics", stage: "Lead", tag: "Bio", time: "2m ago", initials: "JK" },
    { name: "Nodal AI", stage: "Lead", tag: "ML/Infra", time: "1h ago", initials: "MR" },
    { name: "Halo Robotics", stage: "Qualified", tag: "Hardware", time: "3h ago", initials: "JK" },
    {
      name: "Cypher Health",
      stage: "Due Diligence",
      tag: "Health",
      time: "yesterday",
      initials: "AS",
      active: true,
    },
    { name: "Onyx Labs", stage: "Negotiating", tag: "Devtools", time: "2d ago", initials: "MR" },
    { name: "Verde Capital", stage: "Portfolio", tag: "Climate", time: "5d ago", initials: "AS" },
  ];

  return (
    <div className="mx-auto mt-20 max-w-5xl">
      <div className="bg-card overflow-hidden rounded-2xl border shadow-2xl">
        <div className="bg-muted/40 flex items-center gap-1.5 border-b px-4 py-3">
          <span className="bg-foreground/15 size-3 rounded-full" />
          <span className="bg-foreground/15 size-3 rounded-full" />
          <span className="bg-foreground/15 size-3 rounded-full" />
          <span className="text-muted-foreground ml-3 text-xs">caliber.app · alpha-ventures</span>
        </div>
        <div className="grid grid-cols-[200px_1fr]">
          <div className="bg-sidebar text-sidebar-foreground border-r p-4">
            <div className="text-sidebar-foreground/60 text-xs font-semibold tracking-wider uppercase">
              Pipeline
            </div>
            <div className="mt-3 space-y-1">
              <PipelineRow label="Lead" count={12} />
              <PipelineRow label="Qualified" count={5} />
              <PipelineRow label="Due Diligence" count={3} active />
              <PipelineRow label="Negotiating" count={1} />
              <PipelineRow label="Portfolio" count={8} />
              <PipelineRow label="Passed" count={47} muted />
            </div>
          </div>
          <div className="p-2">
            {deals.map((deal) => (
              <PreviewDealRow key={deal.name} {...deal} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PipelineRow({
  label,
  count,
  active,
  muted,
}: {
  label: string;
  count: number;
  active?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={
        "flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs " +
        (active
          ? "bg-foreground text-background font-medium"
          : muted
            ? "text-sidebar-foreground/40"
            : "text-sidebar-foreground/80")
      }
    >
      <span>{label}</span>
      <span className="opacity-70">{count}</span>
    </div>
  );
}

function PreviewDealRow({
  name,
  stage,
  tag,
  time,
  initials,
  active,
}: {
  name: string;
  stage: string;
  tag: string;
  time: string;
  initials: string;
  active?: boolean;
}) {
  return (
    <div
      className={
        "flex items-center justify-between gap-3 rounded-md px-3 py-2.5 text-sm transition-colors " +
        (active ? "bg-muted/60" : "hover:bg-muted/30")
      }
    >
      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
      <span className="bg-secondary text-secondary-foreground hidden rounded px-2 py-0.5 text-xs sm:inline">
        {tag}
      </span>
      <span className="text-muted-foreground hidden text-xs md:inline">{stage}</span>
      <Avatar name={null} email={`${initials.toLowerCase()}@firm.com`} size="xs" />
      <span className="text-muted-foreground hidden text-xs lg:inline">{time}</span>
    </div>
  );
}

// -----------------------------------------------------------------------------

function MagicMoment() {
  return (
    <section className="bg-muted/30 border-t">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            From inbox to investment memo in seconds
          </h2>
          <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
            Forward a pitch. Caliber writes the first pass — you take it from there.
          </p>
        </div>

        <div className="mt-16 grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <EmailCard />
          <ArrowRight className="text-muted-foreground mx-auto hidden size-5 md:block" />
          <DealCard />
        </div>
      </div>
    </section>
  );
}

function EmailCard() {
  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-lg">
      <div className="border-b px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <Mail className="text-muted-foreground size-3.5" />
          <span className="text-muted-foreground">Inbox</span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="space-y-1 text-xs">
          <div>
            <span className="text-muted-foreground">From:</span>{" "}
            <span className="font-medium">jane@solstice.bio</span>
          </div>
          <div>
            <span className="text-muted-foreground">To:</span> <span>partner@firm.com</span>
          </div>
          <div>
            <span className="text-muted-foreground">CC:</span>{" "}
            <span className="font-mono text-[10px]">alpha-ventures-h7g@inbox.caliber</span>
          </div>
        </div>
        <div className="border-t pt-3">
          <div className="text-sm font-semibold">Pitch — Solstice Therapeutics</div>
          <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
            Hi team — sharing our deck for Solstice. We&apos;re developing a small-molecule therapy
            for…
          </p>
        </div>
        <div className="bg-muted/50 flex items-center gap-2 rounded-md p-2 text-xs">
          <Paperclip className="text-muted-foreground size-3.5" />
          <FileText className="text-muted-foreground size-3.5" />
          <span className="font-medium">solstice-deck.pdf</span>
          <span className="text-muted-foreground">2.3 MB</span>
        </div>
      </div>
    </div>
  );
}

function DealCard() {
  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-lg">
      <div className="border-b px-4 py-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Solstice Therapeutics</span>
          <span className="bg-secondary text-secondary-foreground rounded px-2 py-0.5">Lead</span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex gap-2">
          <div className="bg-foreground text-background flex size-7 shrink-0 items-center justify-center rounded-full">
            <Bot className="size-3.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Caliber AI</span>
              <span className="text-muted-foreground">· assessment</span>
            </div>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
              Solstice is developing a small-molecule therapy targeting an under-explored mechanism
              in fibrotic disease. The science is plausible, the IP position credible, and lead
              optimization is roughly 12 months out…
            </p>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              <span className="text-foreground font-medium">Recommendation: Take a meeting.</span>{" "}
              Strong fit with the firm&apos;s thesis on healthspan therapeutics, and the ask is
              consistent with our typical seed ticket. Risk: …
            </p>
          </div>
        </div>
        <div className="bg-muted/50 flex items-center gap-2 rounded-md p-2 text-xs">
          <FileText className="text-muted-foreground size-3.5" />
          <span className="font-medium">solstice-deck.pdf</span>
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------

function Features() {
  const items = [
    {
      icon: Mail,
      title: "Email-in by default",
      description:
        "Every org gets an inbound address. Forward or CC any pitch — Caliber unpacks the email, saves attachments, and creates the deal.",
    },
    {
      icon: Sparkles,
      title: "AI written for the work",
      description:
        "Two-paragraph assessments, scored against your firm's thesis. Pass / Hold / Take a meeting — the same call your analyst would make.",
    },
    {
      icon: Workflow,
      title: "Pipeline that fits the job",
      description:
        "Lead → Qualified → Due Diligence → Negotiating → Portfolio. Stage transitions are manual — the parts that need judgment stay human.",
    },
    {
      icon: Wallet,
      title: "Bring your own AI key",
      description:
        "Caliber doesn't proxy your tokens. Paste an Anthropic key, see your own bill, swap it any time. No margin, no lock-in.",
    },
    {
      icon: Lock,
      title: "Multi-tenant from day one",
      description:
        "Row-level security in the database. Two firms on the same instance can't see each other's deals — not even by accident.",
    },
    {
      icon: ShieldCheck,
      title: "Built on tools you trust",
      description:
        "Next.js, Supabase Postgres, Anthropic Claude. No bespoke infrastructure to babysit, no vendor surprises.",
    },
  ];

  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Built for the way modern firms actually work
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Six features. None of them optional. None of them filler.
          </p>
        </div>

        <div className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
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

// -----------------------------------------------------------------------------

function HowItWorks() {
  const steps = [
    {
      title: "Forward an email",
      description:
        "CC your org's Caliber address on any inbound pitch. Within seconds the deal appears in your pipeline at stage Lead, with the deck saved, the body archived, and the sender added as a contact.",
    },
    {
      title: "Read the AI take",
      description:
        "A two-paragraph assessment lands as the first comment. It compares the company against your firm's written thesis, names the major risks, and recommends Pass / Hold / Take a meeting.",
    },
    {
      title: "Move the deal forward",
      description:
        "Advance stages, add comments, attach term sheets, assign owners. The work that needs your judgment stays in your hands — Caliber handles the rest.",
    },
  ];

  return (
    <section id="how-it-works" className="bg-muted/30 border-t">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Three steps from inbox to investment decision.
          </p>
        </div>

        <ol className="mx-auto mt-16 max-w-3xl space-y-10">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-6">
              <div className="bg-foreground text-background flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                {i + 1}
              </div>
              <div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="text-muted-foreground mt-2 leading-relaxed">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------

function Positioning() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          A dealflow tool, not a CRM
        </h2>
        <p className="text-muted-foreground mt-6 text-lg leading-relaxed">
          Generic CRMs were built for sales teams chasing leads. Legacy dealflow tools were built
          before AI was useful. Caliber is built for what investors actually do all day: triaging
          inbound, pattern-matching against a thesis, deciding who deserves a meeting.
        </p>
        <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
          Everything else is out of scope, by design.
        </p>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------

function FinalCTA() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready to clear your inbox?
        </h2>
        <p className="text-muted-foreground mt-4 text-lg">
          Sign up, set up your firm, forward your first deal — under five minutes.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/sign-up">
              Create your account
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/sign-in">I already have an account</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------

function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-8 text-sm">
        <span className="text-foreground font-semibold tracking-tight">Caliber</span>
        <div className="flex items-center gap-1.5">
          <Inbox className="size-3.5" />
          <span>Inbox-native dealflow for VCs and PE firms.</span>
        </div>
      </div>
    </footer>
  );
}
