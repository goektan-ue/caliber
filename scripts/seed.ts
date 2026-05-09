/**
 * Seed script — populates an org with ~15 realistic deals plus tags, comments,
 * supporting info, source tracking, and contacts. So an empty pipeline
 * doesn't make the deployed app look like a wireframe.
 *
 * Usage:
 *   npm run seed                   # add seed data to the most recent org
 *   npm run seed -- --clear        # soft-delete existing deals first
 *   npm run seed -- --org=<id>     # target a specific org by id
 *
 * Uses the service-role key (read from .env.local), so it bypasses RLS —
 * please don't run this against production.
 */

import { createClient } from "@supabase/supabase-js";

type Stage = "lead" | "qualified" | "due_diligence" | "negotiating" | "portfolio" | "passed";
type Priority = "high" | "medium" | "low";
type SourceType =
  | "inbound_email"
  | "cold_outreach"
  | "conference"
  | "network"
  | "referral"
  | "partner"
  | "other";
type NdaStatus = "not_required" | "pending" | "signed";
type ContactRole = "founder" | "ceo" | "cto" | "management" | "advisor" | "investor" | "other";

interface SeedContact {
  name: string;
  email?: string | null;
  title?: string | null;
  linkedinUrl?: string | null;
  role?: ContactRole | null;
}

interface SeedDeal {
  name: string;
  description: string;
  stage: Stage;
  country: string | null;
  website: string | null;
  tags: string[];
  daysAgo: number;
  priority?: Priority;
  sector?: string;
  round?: string;
  dealSizeUsd?: number;
  ndaStatus?: NdaStatus;
  sourceType?: SourceType;
  sourceNotes?: string;
  contacts?: SeedContact[];
  comments?: SeedComment[];
}

interface SeedComment {
  authorType: "user" | "ai";
  body: string;
  daysAgo: number;
}

const DEALS: SeedDeal[] = [
  {
    name: "Solstice Therapeutics",
    description:
      "Small-molecule therapy targeting an under-explored mechanism in fibrotic disease.",
    stage: "lead",
    country: "United States",
    website: "https://solstice.bio",
    tags: ["Biotech", "Therapeutics"],
    daysAgo: 0,
    priority: "medium",
    sector: "Biotech",
    round: "Seed",
    dealSizeUsd: 4_000_000,
    ndaStatus: "not_required",
    sourceType: "inbound_email",
    contacts: [
      { name: "Alyssa Chen", title: "Co-founder & CEO", role: "ceo", email: "alyssa@solstice.bio" },
      { name: "David Park", title: "Co-founder & CSO", role: "cto", email: "david@solstice.bio" },
    ],
    comments: [aiAssessment("solstice")],
  },
  {
    name: "Nodal AI",
    description: "Distributed inference platform for production ML — sub-second latency at scale.",
    stage: "lead",
    country: "Germany",
    website: "https://nodal.ai",
    tags: ["AI/ML", "Infrastructure"],
    daysAgo: 0,
    priority: "high",
    sector: "Devtools",
    round: "Series A",
    dealSizeUsd: 12_000_000,
    ndaStatus: "pending",
    sourceType: "network",
    sourceNotes: "Intro from Lisa @ Index Ventures.",
    contacts: [
      { name: "Marco Reinhardt", title: "Founder & CEO", role: "founder", email: "marco@nodal.ai" },
    ],
    comments: [aiAssessment("nodal")],
  },
  {
    name: "Halo Robotics",
    description: "Bedside cell-washing robot for transfusion medicine. 510(k) pending.",
    stage: "lead",
    country: "United Kingdom",
    website: null,
    tags: ["MedTech", "Hardware"],
    daysAgo: 1,
    priority: "low",
    sector: "MedTech",
    round: "Seed",
    dealSizeUsd: 6_000_000,
    sourceType: "conference",
    sourceNotes: "Met at MedTech Forum London.",
    contacts: [
      { name: "Sophia Aldridge", title: "CEO", role: "ceo", email: "sophia@halo-rb.co.uk" },
    ],
    comments: [aiAssessment("halo")],
  },
  {
    name: "Verde Climate",
    description:
      "Soil carbon measurement using hyperspectral imaging — first-party data, no offsets.",
    stage: "lead",
    country: "Netherlands",
    website: "https://verde.earth",
    tags: ["Climate", "AgTech"],
    daysAgo: 2,
    priority: "medium",
    sector: "Climate",
    round: "Seed",
    dealSizeUsd: 5_000_000,
    sourceType: "cold_outreach",
    contacts: [
      { name: "Eva van Rijn", title: "Co-founder & CEO", role: "ceo", email: "eva@verde.earth" },
      { name: "Tom Beckers", title: "Co-founder & CTO", role: "cto" },
    ],
    comments: [aiAssessment("verde")],
  },
  {
    name: "Threadcraft",
    description: "B2B marketplace connecting fashion brands with regenerative cotton mills.",
    stage: "lead",
    country: "Germany",
    website: null,
    tags: ["Marketplace", "Sustainability"],
    daysAgo: 3,
    priority: "low",
    sector: "Marketplace",
    round: "Seed",
    dealSizeUsd: 3_000_000,
    sourceType: "inbound_email",
    contacts: [{ name: "Luca Moreau", role: "founder" }],
    comments: [aiAssessment("threadcraft")],
  },
  {
    name: "Cypher Health",
    description: "Patient-controlled health data layer with FHIR exports and consent-as-code.",
    stage: "qualified",
    country: "United States",
    website: "https://cypher.health",
    tags: ["Health", "Privacy"],
    daysAgo: 4,
    priority: "high",
    sector: "Health",
    round: "Series A",
    dealSizeUsd: 14_000_000,
    ndaStatus: "signed",
    sourceType: "partner",
    sourceNotes: "Sourced via Mass General Brigham partnership.",
    contacts: [
      {
        name: "Maya Iyer",
        title: "CEO & Co-founder",
        role: "ceo",
        email: "maya@cypher.health",
        linkedinUrl: "https://linkedin.com/in/mayaiyer",
      },
      { name: "Dan Ostrowski", title: "CTO", role: "cto", email: "dan@cypher.health" },
    ],
    comments: [
      aiAssessment("cypher"),
      userComment(
        "Spoke with Maya Tuesday — clinical pilot at Mass General is real, ~50k patients enrolled. Worth a follow-up call with their CTO.",
        2,
      ),
    ],
  },
  {
    name: "Onyx Labs",
    description: "Open-source observability platform purpose-built for serverless workloads.",
    stage: "qualified",
    country: "United Kingdom",
    website: "https://onyx.dev",
    tags: ["Devtools", "Observability"],
    daysAgo: 7,
    priority: "medium",
    sector: "Devtools",
    round: "Seed",
    dealSizeUsd: 5_500_000,
    ndaStatus: "not_required",
    sourceType: "network",
    contacts: [
      { name: "James Whitfield", title: "Founder", role: "founder", email: "james@onyx.dev" },
    ],
    comments: [
      aiAssessment("onyx"),
      userComment(
        "Decent traction but the OSS-to-paid conversion story is shaky. Holding for two more quarters.",
        3,
      ),
    ],
  },
  {
    name: "Ferrum Capital",
    description: "Embedded financing for industrial equipment manufacturers — pay-per-use.",
    stage: "qualified",
    country: "Switzerland",
    website: null,
    tags: ["Fintech", "B2B"],
    daysAgo: 10,
    priority: "high",
    sector: "Fintech",
    round: "Series A",
    dealSizeUsd: 18_000_000,
    ndaStatus: "signed",
    sourceType: "referral",
    sourceNotes: "Referred by Trumpf machinery exec we know.",
    contacts: [{ name: "Felix Zürcher", title: "CEO", role: "ceo", email: "felix@ferrum.cap" }],
    comments: [aiAssessment("ferrum")],
  },
  {
    name: "Atrium Materials",
    description: "Lab-grown leather alternative using mycelium. Pilot with two luxury brands.",
    stage: "due_diligence",
    country: "Germany",
    website: "https://atriummaterials.com",
    tags: ["Materials", "Sustainability"],
    daysAgo: 14,
    priority: "medium",
    sector: "Materials",
    round: "Series A",
    dealSizeUsd: 9_000_000,
    ndaStatus: "signed",
    sourceType: "conference",
    sourceNotes: "Met founders at Future Fabrics Berlin.",
    contacts: [
      {
        name: "Hannah Adler",
        title: "Co-founder & CEO",
        role: "ceo",
        email: "hannah@atriummaterials.com",
      },
      { name: "Klaus Bergmann", title: "Co-founder & Head of Science", role: "founder" },
    ],
    comments: [
      aiAssessment("atrium"),
      userComment(
        "Met the founders in Berlin. Material samples genuinely impressive. Need to verify the unit-economics claims with an independent lab.",
        6,
      ),
      userComment(
        "Lab results back. COGS ~30% above what they pitched. Still interesting but valuation needs a haircut.",
        2,
      ),
    ],
  },
  {
    name: "Lumen Diagnostics",
    description: "Point-of-care liquid biopsy for early-stage colorectal cancer detection.",
    stage: "due_diligence",
    country: "United States",
    website: "https://lumendx.com",
    tags: ["Diagnostics", "Oncology"],
    daysAgo: 18,
    priority: "high",
    sector: "Diagnostics",
    round: "Series B",
    dealSizeUsd: 25_000_000,
    ndaStatus: "signed",
    sourceType: "network",
    contacts: [
      { name: "Robert Mendes", title: "CEO", role: "ceo", email: "rmendes@lumendx.com" },
      { name: "Dr. Anita Patel", title: "Chief Medical Officer", role: "management" },
    ],
    comments: [
      aiAssessment("lumen"),
      userComment(
        "Reference call with Mayo Clinic researcher confirmed sensitivity numbers. Reg pathway is the gating risk — FDA pre-sub feedback was lukewarm.",
        5,
      ),
    ],
  },
  {
    name: "Pivot Drug Design",
    description: "Generative chemistry platform optimized for protein-protein interaction targets.",
    stage: "negotiating",
    country: "United States",
    website: "https://pivot.bio",
    tags: ["AI/ML", "Pharma"],
    daysAgo: 22,
    priority: "high",
    sector: "Pharma",
    round: "Series A",
    dealSizeUsd: 15_000_000,
    ndaStatus: "signed",
    sourceType: "partner",
    sourceNotes: "Co-investing with Genentech.",
    contacts: [
      {
        name: "Dr. Priya Raghavan",
        title: "Co-founder & CEO",
        role: "ceo",
        email: "priya@pivot.bio",
      },
      { name: "Mark Holzmann", title: "Co-founder & CTO (ex-Schrödinger)", role: "cto" },
    ],
    comments: [
      aiAssessment("pivot"),
      userComment(
        "IC meeting today went well. Greenlight to lead. Sending term sheet end of week.",
        3,
      ),
    ],
  },
  {
    name: "Cobalt Networks",
    description: "Encrypted DNS resolver for enterprises — drop-in replacement, 10x faster.",
    stage: "portfolio",
    country: "Germany",
    website: "https://cobalt.net",
    tags: ["Security", "Networking"],
    daysAgo: 90,
    priority: "medium",
    sector: "Security",
    round: "Series A",
    dealSizeUsd: 11_000_000,
    ndaStatus: "signed",
    sourceType: "inbound_email",
    contacts: [{ name: "Nils Oberhauser", title: "CEO", role: "ceo", email: "nils@cobalt.net" }],
    comments: [
      userComment(
        "Q3 board meeting. Revenue ahead of plan, key hire on the security team closing this week.",
        12,
      ),
    ],
  },
  {
    name: "Spectrum Vision",
    description: "AR-based industrial training for manufacturing workers. Bosch + Siemens pilots.",
    stage: "portfolio",
    country: "Austria",
    website: "https://spectrum.vision",
    tags: ["AR/VR", "Manufacturing"],
    daysAgo: 180,
    priority: "low",
    sector: "Manufacturing",
    round: "Series A",
    dealSizeUsd: 8_500_000,
    ndaStatus: "signed",
    sourceType: "conference",
    contacts: [
      { name: "Sabine Wagner", title: "CEO", role: "ceo", email: "sabine@spectrum.vision" },
    ],
    comments: [
      userComment(
        "Bridge round closed at the term sheet we negotiated. Bosch deal expanded to two more plants.",
        30,
      ),
    ],
  },
  {
    name: "Apex Logistics",
    description: "Last-mile delivery optimization SaaS for regional logistics operators.",
    stage: "passed",
    country: "France",
    website: null,
    tags: ["Logistics"],
    daysAgo: 21,
    priority: "low",
    sector: "Logistics",
    round: "Seed",
    dealSizeUsd: 3_500_000,
    sourceType: "cold_outreach",
    contacts: [{ name: "Camille Perrot", title: "CEO", role: "ceo" }],
    comments: [
      aiAssessment("apex"),
      userComment(
        "Pass — too crowded a market and the team can't articulate a defensible wedge.",
        14,
      ),
    ],
  },
  {
    name: "Beacon Insurance",
    description: "Parametric crop insurance for smallholder farmers in East Africa.",
    stage: "passed",
    country: "Kenya",
    website: null,
    tags: ["Insurance", "AgTech"],
    daysAgo: 35,
    priority: "low",
    sector: "Fintech",
    round: "Seed",
    dealSizeUsd: 4_000_000,
    sourceType: "referral",
    contacts: [{ name: "James Mwangi", title: "Founder", role: "founder" }],
    comments: [
      aiAssessment("beacon"),
      userComment(
        "Mission-aligned, capital-intensive, slow distribution. Outside our risk profile — flagged to two impact funds in the network.",
        28,
      ),
    ],
  },
];

const ASSESSMENTS: Record<string, string> = {
  solstice:
    "Solstice is developing a small-molecule therapy for an under-explored mechanism in fibrotic disease. The science is plausible, the IP position credible, and lead optimization is roughly twelve months out. Initial in-vitro data shows on-target activity at low-nanomolar concentrations, and the founding team has prior experience taking related compounds through IND.\n\nRecommendation: Take a meeting. Strong fit with the firm's healthspan thesis, and the ask is consistent with our typical seed ticket. Risk: pre-clinical efficacy hasn't been validated in animal models yet, and the regulatory path adds time. Worth at least a partner call before the round closes.",
  nodal:
    "Nodal is building a distributed inference platform for production ML, pitching sub-second latency at horizontal scale. The team is technically credible (ex-AWS, ex-Cohere) and the product addresses a genuine pain point as inference moves to the edge. Early design partners include two unicorn-stage AI companies.\n\nRecommendation: Take a meeting. Hot space, but the team's depth and the early customer signal differentiate this from the AI-infrastructure tourists. Risk: they're competing with hyperscaler-funded internal tools and at least two well-funded startups.",
  halo: "Halo is developing a bedside cell-washing robot designed to replace the COBE 2991 ahead of its 2030 market withdrawal. 510(k) submission is in flight; clinical workflow validation is partial. The clinical-engineering team has prior experience taking medical devices through clearance.\n\nRecommendation: Hold. Genuine market opportunity (forced replacement cycle), but the capital requirements are large and the timeline to revenue is longer than our typical seed window. Worth re-engaging post-510(k) clearance, or once they show a hospital LOI.",
  verde:
    "Verde measures soil carbon using hyperspectral imaging — collecting first-party data rather than relying on offset markets. Pilots with three regenerative-ag operators in the EU; data accuracy claims are independently validated. Founding team blends remote-sensing PhDs with a former Bayer agronomist.\n\nRecommendation: Take a meeting. Differentiated approach in a category that mostly sells offsets-as-a-service. Risk: revenue model is still being figured out — they oscillate between selling to corporates and to farmers.",
  threadcraft:
    "Threadcraft is a B2B marketplace connecting fashion brands to regenerative cotton mills. The thesis is that EU sustainability mandates create forced demand. Twelve mills onboarded, four brand customers, GMV is small but growing.\n\nRecommendation: Pass. Marketplace dynamics in textiles are notoriously slow, the team is light on industry depth, and competing initiatives (incl. Higg Index successors) absorb a lot of the same buyer attention. Mission-aligned but not a clear winner.",
  cypher:
    "Cypher is building a patient-controlled health-data layer with FHIR exports and consent-as-code. ~50k patients enrolled through a Mass General pilot, with a clear path to EU GDPR-compliant deployments. Strong technical team (ex-1Password, ex-Apple Health).\n\nRecommendation: Take a meeting. Privacy-first health data is a thesis we've been waiting to express; this team has the credibility to execute. Risk: monetization model still ambiguous — provider-side licensing vs. payer-side data clearing house.",
  onyx: "Onyx is an open-source observability platform built specifically for serverless workloads. Cloud product is in private beta; OSS adoption is real (8k GitHub stars, ~400 active deployments). Team has prior infra experience but no enterprise sales track record.\n\nRecommendation: Hold. The wedge is real, but the OSS-to-paid conversion story is unproven. Worth circling back when they hit $1M ARR or land a meaningful enterprise logo.",
  ferrum:
    "Ferrum offers embedded pay-per-use financing for industrial-equipment manufacturers, replacing traditional leasing. Three OEM partners signed; deal sizes ~€2-5M; default rates within underwriting model. Team blends ex-Klarna with ex-Trumpf machinery industry depth.\n\nRecommendation: Take a meeting. Embedded finance for industrial verticals is under-served; the team's combination of consumer-fintech + manufacturing pedigree is rare. Risk: capital-intensive model that requires growing the balance sheet alongside the SaaS.",
  atrium:
    "Atrium produces a lab-grown leather alternative using mycelium, with active pilots at two European luxury brands. Material properties (tensile strength, hand-feel, durability) are credible per third-party testing. Independent lab COGS analysis came in 30% above the founders' pitched figures.\n\nRecommendation: Take a meeting at a re-set valuation. Material is genuinely impressive and the brand pipeline is strong, but the cost story needs honest re-pricing before we lead. Risk: scale-up CapEx is significant and competing approaches (cellular ag, plant-based) are well-funded.",
  lumen:
    "Lumen develops a point-of-care liquid biopsy for early-stage colorectal cancer detection. Sensitivity / specificity numbers (~85% / ~94% in a 1.2k-patient study) verified by Mayo Clinic reference call. FDA pre-sub feedback flagged study-design concerns that need addressing before pivotal.\n\nRecommendation: Hold. The clinical asset is strong but the regulatory path adds 18-24 months relative to what the team is pitching. Worth re-engaging once the FDA path is clarified or a deeper-pocketed strategic comes in to de-risk the regulatory cost.",
  pivot:
    "Pivot is building a generative chemistry platform optimized for protein-protein interaction targets — a class historically considered undruggable. Two pharma partnerships generating early validation revenue; founding team includes a Schrödinger alum and a Genentech computational chemist.\n\nRecommendation: Lead. Differentiated technical approach, demonstrated revenue traction with credible counterparties, and the team is the right shape. Risk: the gross-margin profile depends on whether the platform stays a service or becomes a product — we'll want a clear answer in the term sheet.",
  apex: "Apex offers last-mile delivery optimization SaaS targeted at regional logistics operators in Western Europe. ~15 paying customers; median ACV €18k; the team is execution-strong but has no defensible technical wedge.\n\nRecommendation: Pass. The category has at least four well-funded incumbents and the team's positioning hasn't crystallized into a clear differentiation. Reasonable founders, wrong market for our stage and check size.",
  beacon:
    "Beacon offers parametric crop insurance for smallholder farmers in East Africa — a thesis-aligned mission with serious capital and distribution challenges. Two regional reinsurance partners signed, ~12k farmers enrolled, claim payout speed is genuinely better than legacy alternatives.\n\nRecommendation: Pass. Capital-intensive model, slow distribution, and the regulatory environment varies country by country. Outside our risk profile but worth flagging to dedicated impact funds — Acumen and Mercy Corps Ventures should be a fit.",
};

function aiAssessment(key: string): SeedComment {
  return { authorType: "ai", body: ASSESSMENTS[key] ?? "Assessment placeholder.", daysAgo: 0 };
}

function userComment(body: string, daysAgo: number): SeedComment {
  return { authorType: "user", body, daysAgo };
}

// -----------------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);
  const shouldClear = args.includes("--clear");
  const orgArg = args.find((a) => a.startsWith("--org="))?.split("=")[1];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.");
    process.exit(1);
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let orgId = orgArg;
  if (!orgId) {
    const { data: orgs, error } = await supabase
      .from("orgs")
      .select("id, name, created_at")
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    if (!orgs || orgs.length === 0) {
      console.error("No orgs found. Sign up and create one first.");
      process.exit(1);
    }
    orgId = orgs[0].id;
    console.log(`Targeting org: ${orgs[0].name} (${orgId})`);
  } else {
    console.log(`Targeting org: ${orgId}`);
  }

  const { data: members } = await supabase
    .from("org_members")
    .select("user_id")
    .eq("org_id", orgId)
    .limit(1);
  const ownerId = members?.[0]?.user_id ?? null;

  if (shouldClear) {
    console.log("Soft-deleting existing deals…");
    const { error } = await supabase
      .from("deals")
      .update({ deleted_at: new Date().toISOString() })
      .eq("org_id", orgId)
      .is("deleted_at", null);
    if (error) console.warn("Clear failed:", error.message);
  }

  const allTagNames = Array.from(new Set(DEALS.flatMap((d) => d.tags))).map((t) => t.toLowerCase());
  const tagMap = new Map<string, string>();

  for (const tagName of allTagNames) {
    const { data: existing } = await supabase
      .from("tags")
      .select("id")
      .eq("org_id", orgId)
      .eq("name", tagName)
      .maybeSingle();
    if (existing) {
      tagMap.set(tagName, existing.id);
      continue;
    }
    const { data: inserted, error } = await supabase
      .from("tags")
      .insert({ org_id: orgId, name: tagName })
      .select("id")
      .single();
    if (error) {
      console.warn(`Tag "${tagName}" failed:`, error.message);
      continue;
    }
    if (inserted) tagMap.set(tagName, inserted.id);
  }

  console.log(`Inserting ${DEALS.length} deals…`);
  for (const seed of DEALS) {
    const createdAt = daysAgoIso(seed.daysAgo);
    const { data: deal, error } = await supabase
      .from("deals")
      .insert({
        org_id: orgId,
        name: seed.name,
        description: seed.description,
        website: seed.website,
        country: seed.country,
        stage: seed.stage,
        status: "active",
        owner_id: ownerId,
        priority: seed.priority ?? null,
        sector: seed.sector ?? null,
        round: seed.round ?? null,
        deal_size_usd: seed.dealSizeUsd ?? null,
        nda_status: seed.ndaStatus ?? null,
        source_type: seed.sourceType ?? null,
        source_notes: seed.sourceNotes ?? null,
        created_at: createdAt,
        last_activity_at: createdAt,
      })
      .select("id")
      .single();
    if (error || !deal) {
      console.warn(`Deal "${seed.name}" failed:`, error?.message);
      continue;
    }

    for (const tagName of seed.tags) {
      const tagId = tagMap.get(tagName.toLowerCase());
      if (tagId) {
        await supabase.from("deal_tags").insert({ deal_id: deal.id, tag_id: tagId });
      }
    }

    for (const c of seed.contacts ?? []) {
      await supabase.from("contacts").insert({
        org_id: orgId,
        deal_id: deal.id,
        name: c.name,
        email: c.email ?? null,
        title: c.title ?? null,
        linkedin_url: c.linkedinUrl ?? null,
        role: c.role ?? null,
      });
    }

    let mostRecent = createdAt;
    for (const c of seed.comments ?? []) {
      const at = daysAgoIso(c.daysAgo);
      if (at > mostRecent) mostRecent = at;
      await supabase.from("comments").insert({
        deal_id: deal.id,
        author_type: c.authorType,
        author_id: c.authorType === "user" ? ownerId : null,
        body_md: c.body,
        created_at: at,
      });
    }

    if (mostRecent !== createdAt) {
      await supabase.from("deals").update({ last_activity_at: mostRecent }).eq("id", deal.id);
    }

    console.log(`  ✓ ${seed.name}`);
  }

  console.log("Done.");
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - Math.floor(Math.random() * 12));
  return d.toISOString();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
