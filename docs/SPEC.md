# Caliber — Product Specification

## 1. Vision

Caliber replaces the "junior analyst manually triaging inbound deals" with an AI-driven first pass, while preserving every human-in-the-loop step that matters. It is a deal management system for VCs and PE firms, with a deliberate refusal to grow into a CRM.

The unfair advantage is the email-in path: forward any pitch, receive a structured deal with a two-paragraph assessment minutes later. Everything else flows from that.

## 2. Target User

Investment professionals at venture capital, corporate venturing, and private equity firms who:

- Receive inbound deals predominantly via email
- Have a defined investment thesis they evaluate against
- Want every deal logged, every email archived, and every assessment available to the team
- Currently use Sevanta Dealflow, Affinity, Notion, or spreadsheets

The first design partner is Apollo Health Ventures (longevity / healthspan focus). The product is built so a second customer with a different thesis works without code changes — the thesis is data, not configuration.

## 3. Scope

### In Scope (V1)

Every feature must have a deal as its anchor.

- **Pipeline stages** — Lead → Qualified Lead → Due Diligence → Negotiating → Portfolio (and Passed)
- **Email ingestion** — CC the org's Caliber address; deal is auto-created with attachments, body archived, AI assessment generated as the first comment
- **AI assessment** — two-paragraph evaluation against the org's investment thesis, generated with the user's Anthropic key (BYOK)
- **Files** — pitch decks and other documents stored per deal in Supabase Storage
- **Comments** — threaded discussion per deal, AI-generated comments clearly labeled
- **Tags** — light per-org taxonomy (Biomarker, Therapeutics, etc.)
- **Owner & team** — primary owner plus team members per deal
- **Tasks** — lightweight to-dos attached to a deal
- **AI chatbot** — corner widget; ask questions across the org's deal data (RAG over pgvector embeddings)
- **Search & filters** — by stage, owner, tag, status, date
- **Reports** — pipeline funnel, stage aging, basic activity counts
- **Multi-tenant** — orgs are fully isolated; users belong to one org (V1)

### Out of Scope (Hard Line)

The following CRM-creep features are explicitly excluded. If any of them comes up later, it needs its own scoping discussion before it gets a line of code:

- LP communication / investor reporting
- Outbound sequences / sales-style email automation
- Cap table tooling, term sheet generation
- Portfolio company operations (KPI tracking, board reporting)
- Generic company database independent of deals
- Founder-facing submission portal
- Public deal-sharing pages
- Pipeline forecasting / probability scoring

Rule of thumb: if it has no deal as its anchor, it does not belong in Caliber.

## 4. Core User Flows

### 4.1 New Org Setup

1. User signs up (email + password or magic link)
2. Creates org: name, what the firm does, investment thesis (free text plus tags)
3. Invites colleagues by email
4. Adds Anthropic API key (optional but unlocks AI features)
5. Optionally adds funds (Fund 1, Fund 2, etc.) for deal categorization

### 4.2 Inbound Deal via Email

1. Founder or contact sends a pitch to a partner's email
2. Partner forwards or CCs the email to the org's Caliber address: `<org-slug>-<token>@inbox.caliber.app`
3. Caliber receives the email via webhook (Cloudflare or Postmark)
4. Deal is auto-created at stage **Lead**:
   - Subject → deal name (heuristically cleaned: "FW:", "RE:" stripped)
   - Body → archived as a Mail Item on the deal
   - Attachments → uploaded to Supabase Storage, linked as Files
   - Sender → linked as a Contact
5. Background job (Inngest) runs:
   - Extracts text from PDF deck
   - Calls Anthropic with org thesis + deck content + email body
   - Generates a two-paragraph assessment
   - Posts the assessment as the first comment on the deal, labeled `[AI]`
6. Forwarder (or default org owner) receives a notification

### 4.3 Manual Pipeline Movement

1. User opens a deal at stage Lead, reviews the AI assessment
2. Clicks the stage button to advance: Qualified Lead, Due Diligence, etc.
3. Adds comments, tasks, files manually as work progresses
4. Stage changes are logged to the activity feed

### 4.4 AI Chatbot Query

1. User clicks the chatbot in the corner
2. Asks: "What did we say about longevity deals last quarter?"
3. System embeds the query, retrieves top-K matching deals/comments from pgvector
4. Calls Anthropic with retrieved context, streams the response
5. Citations link back to source deals and comments

## 5. Architecture

### Frontend

- Next.js 15 with App Router
- TypeScript
- shadcn/ui + Tailwind for components
- TanStack Query for server state
- Vercel AI SDK for streaming chatbot

### Backend

- Supabase Postgres for primary data
- Supabase Auth for user identity
- Supabase Storage for files
- pgvector for embeddings
- Row-Level Security enforces org isolation on every table

### Background Jobs

- Inngest for AI calls (Anthropic latency exceeds Vercel function timeouts)
- Each job is idempotent and retryable

### Email Ingestion

- **Recommendation: Cloudflare Email Workers** — cheap, modern, JS-native
- Alternative: Postmark Inbound — more polished UI, paid past free tier
- Decision lands in Phase 4 once we've confirmed real-world latency and attachment handling

### AI

- Anthropic SDK, server-side only
- BYOK: each org stores its API key encrypted at rest (Supabase Vault)
- Token spend logged per org per call for visibility
- No system fallback — orgs without keys see AI features disabled with a clear nudge to add one

## 6. Multi-Tenancy Model

- One user belongs to one org (V1; relax later if multi-org support becomes a real ask)
- Each org has Admins and Members
- Admins can invite/remove members, edit org settings, manage API keys, manage funds
- Members can do everything else (CRUD on deals, comments, files, tasks)
- Cross-org visibility is impossible at the database level via RLS, not just at the application layer

## 7. Open Questions / Decisions Pending

- **Email provider**: Cloudflare vs. Postmark — decision in Phase 4
- **Domain**: needs to be purchased; candidates: `caliber.vc`, `getcaliber.com`, `usecaliber.com` — pending availability check
- **Migration from Sevanta**: cut-off vs. import — TBD per customer
- **Pricing model**: deferred until product validates internally with Apollo

## 8. Non-Goals (Worth Stating)

- Beating Affinity at relationship intelligence (different product, different bet)
- Replacing portfolio management tools (different product)
- Becoming a "VC operating system" (the fastest known route to scope death)
