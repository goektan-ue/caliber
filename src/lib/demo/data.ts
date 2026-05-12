/**
 * In-memory demo dataset. Powers the public `/demo` tour — no login, no DB,
 * everything is read-only and resets on page load. Shapes match what the
 * production components expect, so they render with the same visual fidelity.
 */

import type { Stage } from "@/lib/constants/stages";
import type { ContactRole, NdaStatus, Priority, SourceType } from "@/lib/constants/deal-fields";

export const DEMO_ORG = {
  id: "demo-org",
  name: "Alpha Ventures",
  description: "Early-stage venture capital. Seed to Series A. Europe and the US.",
  thesis:
    "We back technical founders building defensible infrastructure for the next generation of software, healthcare, and climate. Strong scientific or engineering depth, evidence of early traction, and a clear path to category leadership.",
};

export const DEMO_USER = {
  id: "demo-user",
  email: "demo@caliber.app",
  displayName: "Demo User",
  role: "admin" as const,
};

export const DEMO_TEAM = [
  { userId: "demo-user", email: "demo@caliber.app", displayName: "Demo User" },
  { userId: "demo-jk", email: "jordan@alpha.vc", displayName: "Jordan Kim" },
  { userId: "demo-mr", email: "morgan@alpha.vc", displayName: "Morgan Reyes" },
  { userId: "demo-as", email: "alex@alpha.vc", displayName: "Alex Storm" },
];

export const DEMO_USER_LOOKUP: Record<string, { displayName: string | null; email: string }> =
  Object.fromEntries(
    DEMO_TEAM.map((u) => [u.userId, { displayName: u.displayName, email: u.email }]),
  );

export const DEMO_FUNDS = [
  { id: "fund-i", name: "Fund I" },
  { id: "fund-ii", name: "Fund II" },
  { id: "fund-opp", name: "Opportunity Fund" },
] as const;

/** Which funds each deal is assigned to (multi-fund support). */
export const DEMO_DEAL_FUNDS: Record<string, string[]> = {
  "deal-solstice": ["fund-ii"],
  "deal-nodal": ["fund-i", "fund-ii"],
  "deal-halo": ["fund-i"],
  "deal-cypher": ["fund-ii", "fund-opp"],
  "deal-onyx": ["fund-i"],
  "deal-pivot": ["fund-ii", "fund-opp"],
  "deal-cobalt": ["fund-opp"],
  "deal-atrium": ["fund-i"],
  "deal-apex": [],
};

export interface DemoContact {
  id: string;
  name: string;
  email: string | null;
  title: string | null;
  linkedin_url: string | null;
  role: ContactRole | null;
  deal_id: string;
}

export interface DemoComment {
  id: string;
  author_type: "user" | "ai";
  author_id: string | null;
  body_md: string;
  created_at: string;
}

export interface DemoTask {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  assigned_to: string | null;
  deal_id: string;
}

export interface DemoFile {
  id: string;
  filename: string;
  storage_path: string;
  size_bytes: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface DemoHistory {
  id: string;
  event_type: string;
  from_value: string | null;
  to_value: string | null;
  actor_id: string | null;
  created_at: string;
}

export interface DemoMail {
  id: string;
  deal_id: string;
  subject: string;
  from_address: string;
  to_addresses: string[];
  cc_addresses: string[];
  body_text: string;
  received_at: string;
}

export interface DemoDeal {
  id: string;
  name: string;
  description: string | null;
  website: string | null;
  country: string | null;
  stage: Stage;
  status: "active" | "inactive";
  priority: Priority | null;
  sector: string | null;
  round: string | null;
  deal_size_usd: number | null;
  nda_status: NdaStatus | null;
  source_type: SourceType | null;
  source_notes: string | null;
  owner_id: string | null;
  created_at: string;
  last_activity_at: string;
  tags: string[];
  contacts: DemoContact[];
  comments: DemoComment[];
  tasks: DemoTask[];
  files: DemoFile[];
  history: DemoHistory[];
  mails: DemoMail[];
}

const ASSESSMENTS: Record<string, string> = {
  solstice:
    "Solstice is developing a small-molecule therapy for an under-explored mechanism in fibrotic disease. The science is plausible, the IP position credible, and lead optimization is roughly twelve months out. Initial in-vitro data shows on-target activity at low-nanomolar concentrations.\n\nRecommendation: Take a meeting. Strong fit with the firm's healthspan thesis. Risk: pre-clinical efficacy hasn't been validated in animal models yet, regulatory path adds time.",
  nodal:
    "Nodal is building a distributed inference platform for production ML, pitching sub-second latency at horizontal scale. The team is technically credible (ex-AWS, ex-Cohere) and the product addresses a genuine pain point as inference moves to the edge.\n\nRecommendation: Take a meeting. Hot space, but the team's depth and early customer signal differentiate this from AI-infrastructure tourists. Risk: competing with hyperscaler-funded internal tools.",
  halo: "Halo is developing a bedside cell-washing robot designed to replace the COBE 2991 ahead of its 2030 market withdrawal. 510(k) submission is in flight; clinical workflow validation is partial.\n\nRecommendation: Hold. Genuine market opportunity (forced replacement cycle), but capital requirements are large and timeline to revenue is longer than our typical seed window.",
  cypher:
    "Cypher is building a patient-controlled health-data layer with FHIR exports and consent-as-code. ~50k patients enrolled through a Mass General pilot, with a clear path to EU GDPR-compliant deployments. Strong technical team.\n\nRecommendation: Take a meeting. Privacy-first health data is a thesis we've been waiting to express; this team has the credibility to execute.",
  onyx: "Onyx is an open-source observability platform built specifically for serverless workloads. Cloud product is in private beta; OSS adoption is real (8k GitHub stars, ~400 active deployments).\n\nRecommendation: Hold. The wedge is real, but the OSS-to-paid conversion story is unproven. Worth circling back when they hit $1M ARR.",
  pivot:
    "Pivot is building a generative chemistry platform optimized for protein-protein interaction targets — a class historically considered undruggable. Two pharma partnerships generating early validation revenue.\n\nRecommendation: Lead. Differentiated technical approach, demonstrated revenue traction with credible counterparties, the team is the right shape.",
  apex: "Apex offers last-mile delivery optimization SaaS targeted at regional logistics operators in Western Europe. ~15 paying customers; median ACV €18k.\n\nRecommendation: Pass. The category has at least four well-funded incumbents and the team's positioning hasn't crystallized into a clear differentiation.",
};

function dateAgo(days: number, hours = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d.toISOString();
}

export const DEMO_DEALS: DemoDeal[] = [
  {
    id: "deal-solstice",
    name: "Solstice Therapeutics",
    description:
      "Small-molecule therapy targeting an under-explored mechanism in fibrotic disease.",
    website: "https://solstice.bio",
    country: "United States",
    stage: "lead",
    status: "active",
    priority: "medium",
    sector: "Biotech",
    round: "Seed",
    deal_size_usd: 4_000_000,
    nda_status: "not_required",
    source_type: "inbound_email",
    source_notes: null,
    owner_id: "demo-user",
    created_at: dateAgo(0, 5),
    last_activity_at: dateAgo(0, 1),
    tags: ["biotech", "therapeutics"],
    contacts: [
      {
        id: "c-solstice-1",
        name: "Alyssa Chen",
        email: "alyssa@solstice.bio",
        title: "Co-founder & CEO",
        linkedin_url: "https://linkedin.com/in/alyssa-chen",
        role: "ceo",
        deal_id: "deal-solstice",
      },
      {
        id: "c-solstice-2",
        name: "David Park",
        email: "david@solstice.bio",
        title: "Co-founder & CSO",
        linkedin_url: null,
        role: "founder",
        deal_id: "deal-solstice",
      },
    ],
    comments: [
      {
        id: "cm-solstice-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.solstice,
        created_at: dateAgo(0, 4),
      },
    ],
    tasks: [
      {
        id: "t-solstice-1",
        title: "Reference call with Stanford fibrosis lab",
        description: "Verify the mechanism claim independently.",
        due_date: dateAgo(-3),
        completed_at: null,
        assigned_to: "demo-user",
        deal_id: "deal-solstice",
      },
    ],
    files: [
      {
        id: "f-solstice-1",
        filename: "solstice-deck.pdf",
        storage_path: "demo/solstice-deck.pdf",
        size_bytes: 2_300_000,
        mime_type: "application/pdf",
        created_at: dateAgo(0, 5),
      },
    ],
    history: [
      {
        id: "h-solstice-1",
        event_type: "created",
        from_value: null,
        to_value: "lead",
        actor_id: "demo-user",
        created_at: dateAgo(0, 5),
      },
    ],
    mails: [
      {
        id: "m-solstice-1",
        deal_id: "deal-solstice",
        subject: "Pitch — Solstice Therapeutics",
        from_address: "alyssa@solstice.bio",
        to_addresses: ["demo@caliber.app"],
        cc_addresses: ["alpha-ventures-h7g@inbox.caliber"],
        body_text:
          "Hi team — sharing our deck for Solstice. We're developing a small-molecule therapy for fibrotic disease, currently in late-stage lead optimization. Would love your thoughts.",
        received_at: dateAgo(0, 5),
      },
    ],
  },
  {
    id: "deal-nodal",
    name: "Nodal AI",
    description: "Distributed inference platform for production ML — sub-second latency at scale.",
    website: "https://nodal.ai",
    country: "Germany",
    stage: "lead",
    status: "active",
    priority: "high",
    sector: "Devtools",
    round: "Series A",
    deal_size_usd: 12_000_000,
    nda_status: "pending",
    source_type: "network",
    source_notes: "Intro from Lisa @ Index Ventures.",
    owner_id: "demo-jk",
    created_at: dateAgo(1),
    last_activity_at: dateAgo(0, 8),
    tags: ["ai/ml", "infrastructure"],
    contacts: [
      {
        id: "c-nodal-1",
        name: "Marco Reinhardt",
        email: "marco@nodal.ai",
        title: "Founder & CEO",
        linkedin_url: "https://linkedin.com/in/marco-reinhardt",
        role: "founder",
        deal_id: "deal-nodal",
      },
    ],
    comments: [
      {
        id: "cm-nodal-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.nodal,
        created_at: dateAgo(1),
      },
    ],
    tasks: [],
    files: [
      {
        id: "f-nodal-1",
        filename: "nodal-pitch-deck.pdf",
        storage_path: "demo/nodal.pdf",
        size_bytes: 4_100_000,
        mime_type: "application/pdf",
        created_at: dateAgo(1),
      },
    ],
    history: [],
    mails: [],
  },
  {
    id: "deal-halo",
    name: "Halo Robotics",
    description: "Bedside cell-washing robot for transfusion medicine. 510(k) pending.",
    website: null,
    country: "United Kingdom",
    stage: "lead",
    status: "active",
    priority: "low",
    sector: "MedTech",
    round: "Seed",
    deal_size_usd: 6_000_000,
    nda_status: null,
    source_type: "conference",
    source_notes: "Met at MedTech Forum London.",
    owner_id: "demo-mr",
    created_at: dateAgo(2),
    last_activity_at: dateAgo(1),
    tags: ["medtech", "hardware"],
    contacts: [
      {
        id: "c-halo-1",
        name: "Sophia Aldridge",
        email: "sophia@halo-rb.co.uk",
        title: "CEO",
        linkedin_url: null,
        role: "ceo",
        deal_id: "deal-halo",
      },
    ],
    comments: [
      {
        id: "cm-halo-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.halo,
        created_at: dateAgo(2),
      },
    ],
    tasks: [],
    files: [],
    history: [],
    mails: [],
  },
  {
    id: "deal-cypher",
    name: "Cypher Health",
    description: "Patient-controlled health data layer with FHIR exports and consent-as-code.",
    website: "https://cypher.health",
    country: "United States",
    stage: "qualified",
    status: "active",
    priority: "high",
    sector: "Health",
    round: "Series A",
    deal_size_usd: 14_000_000,
    nda_status: "signed",
    source_type: "partner",
    source_notes: "Sourced via Mass General Brigham partnership.",
    owner_id: "demo-user",
    created_at: dateAgo(4),
    last_activity_at: dateAgo(2),
    tags: ["health", "privacy"],
    contacts: [
      {
        id: "c-cypher-1",
        name: "Maya Iyer",
        email: "maya@cypher.health",
        title: "CEO & Co-founder",
        linkedin_url: "https://linkedin.com/in/mayaiyer",
        role: "ceo",
        deal_id: "deal-cypher",
      },
      {
        id: "c-cypher-2",
        name: "Dan Ostrowski",
        email: "dan@cypher.health",
        title: "CTO",
        linkedin_url: null,
        role: "cto",
        deal_id: "deal-cypher",
      },
    ],
    comments: [
      {
        id: "cm-cypher-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.cypher,
        created_at: dateAgo(4),
      },
      {
        id: "cm-cypher-1",
        author_type: "user",
        author_id: "demo-user",
        body_md:
          "Spoke with Maya Tuesday — clinical pilot at Mass General is real, ~50k patients enrolled. Worth a follow-up call with their CTO.",
        created_at: dateAgo(2),
      },
    ],
    tasks: [
      {
        id: "t-cypher-1",
        title: "Schedule technical deep-dive with Dan",
        description: null,
        due_date: dateAgo(-2),
        completed_at: null,
        assigned_to: "demo-user",
        deal_id: "deal-cypher",
      },
    ],
    files: [],
    history: [
      {
        id: "h-cypher-1",
        event_type: "stage_change",
        from_value: "lead",
        to_value: "qualified",
        actor_id: "demo-user",
        created_at: dateAgo(3),
      },
    ],
    mails: [],
  },
  {
    id: "deal-onyx",
    name: "Onyx Labs",
    description: "Open-source observability platform purpose-built for serverless workloads.",
    website: "https://onyx.dev",
    country: "United Kingdom",
    stage: "qualified",
    status: "active",
    priority: "medium",
    sector: "Devtools",
    round: "Seed",
    deal_size_usd: 5_500_000,
    nda_status: "not_required",
    source_type: "network",
    source_notes: null,
    owner_id: "demo-jk",
    created_at: dateAgo(7),
    last_activity_at: dateAgo(3),
    tags: ["devtools", "observability"],
    contacts: [
      {
        id: "c-onyx-1",
        name: "James Whitfield",
        email: "james@onyx.dev",
        title: "Founder",
        linkedin_url: null,
        role: "founder",
        deal_id: "deal-onyx",
      },
    ],
    comments: [
      {
        id: "cm-onyx-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.onyx,
        created_at: dateAgo(7),
      },
      {
        id: "cm-onyx-1",
        author_type: "user",
        author_id: "demo-jk",
        body_md:
          "Decent traction but the OSS-to-paid conversion story is shaky. Holding for two more quarters.",
        created_at: dateAgo(3),
      },
    ],
    tasks: [],
    files: [],
    history: [],
    mails: [],
  },
  {
    id: "deal-atrium",
    name: "Atrium Materials",
    description: "Lab-grown leather alternative using mycelium. Pilot with two luxury brands.",
    website: "https://atriummaterials.com",
    country: "Germany",
    stage: "due_diligence",
    status: "active",
    priority: "medium",
    sector: "Materials",
    round: "Series A",
    deal_size_usd: 9_000_000,
    nda_status: "signed",
    source_type: "conference",
    source_notes: "Met founders at Future Fabrics Berlin.",
    owner_id: "demo-as",
    created_at: dateAgo(14),
    last_activity_at: dateAgo(2),
    tags: ["materials", "sustainability"],
    contacts: [
      {
        id: "c-atrium-1",
        name: "Hannah Adler",
        email: "hannah@atriummaterials.com",
        title: "Co-founder & CEO",
        linkedin_url: null,
        role: "ceo",
        deal_id: "deal-atrium",
      },
      {
        id: "c-atrium-2",
        name: "Klaus Bergmann",
        email: null,
        title: "Co-founder & Head of Science",
        linkedin_url: null,
        role: "founder",
        deal_id: "deal-atrium",
      },
    ],
    comments: [
      {
        id: "cm-atrium-1",
        author_type: "user",
        author_id: "demo-as",
        body_md:
          "Met the founders in Berlin. Material samples genuinely impressive. Need to verify the unit-economics claims with an independent lab.",
        created_at: dateAgo(8),
      },
      {
        id: "cm-atrium-2",
        author_type: "user",
        author_id: "demo-as",
        body_md:
          "Lab results back. COGS ~30% above what they pitched. Still interesting but valuation needs a haircut.",
        created_at: dateAgo(2),
      },
    ],
    tasks: [],
    files: [],
    history: [
      {
        id: "h-atrium-1",
        event_type: "stage_change",
        from_value: "qualified",
        to_value: "due_diligence",
        actor_id: "demo-as",
        created_at: dateAgo(10),
      },
    ],
    mails: [],
  },
  {
    id: "deal-pivot",
    name: "Pivot Drug Design",
    description: "Generative chemistry platform optimized for protein-protein interaction targets.",
    website: "https://pivot.bio",
    country: "United States",
    stage: "negotiating",
    status: "active",
    priority: "high",
    sector: "Pharma",
    round: "Series A",
    deal_size_usd: 15_000_000,
    nda_status: "signed",
    source_type: "partner",
    source_notes: "Co-investing with Genentech.",
    owner_id: "demo-user",
    created_at: dateAgo(22),
    last_activity_at: dateAgo(3),
    tags: ["ai/ml", "pharma"],
    contacts: [
      {
        id: "c-pivot-1",
        name: "Dr. Priya Raghavan",
        email: "priya@pivot.bio",
        title: "Co-founder & CEO",
        linkedin_url: null,
        role: "ceo",
        deal_id: "deal-pivot",
      },
    ],
    comments: [
      {
        id: "cm-pivot-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.pivot,
        created_at: dateAgo(22),
      },
      {
        id: "cm-pivot-1",
        author_type: "user",
        author_id: "demo-user",
        body_md: "IC meeting today went well. Greenlight to lead. Sending term sheet end of week.",
        created_at: dateAgo(3),
      },
    ],
    tasks: [
      {
        id: "t-pivot-1",
        title: "Send term sheet",
        description: null,
        due_date: dateAgo(-1),
        completed_at: null,
        assigned_to: "demo-user",
        deal_id: "deal-pivot",
      },
      {
        id: "t-pivot-2",
        title: "IC follow-up call",
        description: "Address remaining questions on data rights.",
        due_date: null,
        completed_at: dateAgo(2),
        assigned_to: "demo-user",
        deal_id: "deal-pivot",
      },
    ],
    files: [],
    history: [
      {
        id: "h-pivot-1",
        event_type: "stage_change",
        from_value: "due_diligence",
        to_value: "negotiating",
        actor_id: "demo-user",
        created_at: dateAgo(5),
      },
    ],
    mails: [],
  },
  {
    id: "deal-cobalt",
    name: "Cobalt Networks",
    description: "Encrypted DNS resolver for enterprises — drop-in replacement, 10x faster.",
    website: "https://cobalt.net",
    country: "Germany",
    stage: "portfolio",
    status: "active",
    priority: "medium",
    sector: "Security",
    round: "Series A",
    deal_size_usd: 11_000_000,
    nda_status: "signed",
    source_type: "inbound_email",
    source_notes: null,
    owner_id: "demo-mr",
    created_at: dateAgo(90),
    last_activity_at: dateAgo(12),
    tags: ["security", "networking"],
    contacts: [
      {
        id: "c-cobalt-1",
        name: "Nils Oberhauser",
        email: "nils@cobalt.net",
        title: "CEO",
        linkedin_url: null,
        role: "ceo",
        deal_id: "deal-cobalt",
      },
    ],
    comments: [
      {
        id: "cm-cobalt-1",
        author_type: "user",
        author_id: "demo-mr",
        body_md:
          "Q3 board meeting. Revenue ahead of plan, key hire on the security team closing this week.",
        created_at: dateAgo(12),
      },
    ],
    tasks: [],
    files: [],
    history: [],
    mails: [],
  },
  {
    id: "deal-apex",
    name: "Apex Logistics",
    description: "Last-mile delivery optimization SaaS for regional logistics operators.",
    website: null,
    country: "France",
    stage: "passed",
    status: "active",
    priority: "low",
    sector: "Logistics",
    round: "Seed",
    deal_size_usd: 3_500_000,
    nda_status: null,
    source_type: "cold_outreach",
    source_notes: null,
    owner_id: "demo-jk",
    created_at: dateAgo(21),
    last_activity_at: dateAgo(14),
    tags: ["logistics"],
    contacts: [
      {
        id: "c-apex-1",
        name: "Camille Perrot",
        email: null,
        title: "CEO",
        linkedin_url: null,
        role: "ceo",
        deal_id: "deal-apex",
      },
    ],
    comments: [
      {
        id: "cm-apex-ai",
        author_type: "ai",
        author_id: null,
        body_md: ASSESSMENTS.apex,
        created_at: dateAgo(21),
      },
      {
        id: "cm-apex-1",
        author_type: "user",
        author_id: "demo-jk",
        body_md: "Pass — too crowded a market and the team can't articulate a defensible wedge.",
        created_at: dateAgo(14),
      },
    ],
    tasks: [],
    files: [],
    history: [],
    mails: [],
  },
];

export function getDemoDeal(id: string): DemoDeal | undefined {
  return DEMO_DEALS.find((d) => d.id === id);
}

export function getAllDemoTasks() {
  return DEMO_DEALS.flatMap((d) => d.tasks);
}

export function getAllDemoContacts() {
  return DEMO_DEALS.flatMap((d) => d.contacts);
}

export function getDemoContact(id: string): DemoContact | undefined {
  return getAllDemoContacts().find((c) => c.id === id);
}

export interface DemoActivityEvent {
  kind: string;
  event_id: string;
  deal_id: string | null;
  deal_name: string | null;
  actor_id: string | null;
  summary: string;
  detail: string | null;
  from_value: string | null;
  to_value: string | null;
  created_at: string;
}

/**
 * Reconstructs a unified activity feed across all demo deals — stage changes,
 * comments, files, inbound emails. Sorted by recency. Mirrors the shape of the
 * activity_feed Postgres RPC so the same UI component renders both.
 */
export function getDemoActivityFeed(actorId?: string | null): DemoActivityEvent[] {
  const events: DemoActivityEvent[] = [];

  for (const d of DEMO_DEALS) {
    for (const h of d.history) {
      if (h.event_type !== "stage_change") continue;
      events.push({
        kind: "stage_change",
        event_id: `h-${h.id}`,
        deal_id: d.id,
        deal_name: d.name,
        actor_id: h.actor_id,
        summary: "changed stage",
        detail: null,
        from_value: h.from_value,
        to_value: h.to_value,
        created_at: h.created_at,
      });
    }
    for (const c of d.comments) {
      events.push({
        kind: c.author_type === "ai" ? "ai_comment" : "comment",
        event_id: `cm-${c.id}`,
        deal_id: d.id,
        deal_name: d.name,
        actor_id: c.author_id,
        summary: c.author_type === "ai" ? "added an AI memo" : "added a comment",
        detail: c.body_md.slice(0, 280),
        from_value: null,
        to_value: null,
        created_at: c.created_at,
      });
    }
    for (const f of d.files) {
      events.push({
        kind: "file_upload",
        event_id: `fl-${f.id}`,
        deal_id: d.id,
        deal_name: d.name,
        actor_id: d.owner_id,
        summary: `uploaded ${f.filename}`,
        detail: null,
        from_value: null,
        to_value: null,
        created_at: f.created_at,
      });
    }
    for (const m of d.mails) {
      events.push({
        kind: "email_in",
        event_id: `m-${m.id}`,
        deal_id: d.id,
        deal_name: d.name,
        actor_id: null,
        summary: `email from ${m.from_address}`,
        detail: m.subject ?? m.body_text.slice(0, 280),
        from_value: null,
        to_value: null,
        created_at: m.received_at,
      });
    }
  }

  events.sort((a, b) => b.created_at.localeCompare(a.created_at));

  if (actorId) return events.filter((e) => e.actor_id === actorId);
  return events;
}
