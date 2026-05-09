# Caliber — Roadmap

Caliber is built in seven phases. Each phase ends with a working, demonstrable artifact and a clear stop point — no half-finished features blocking the next phase.

## Phase 0 — Specification & Conventions ✓ done

**Goal:** lock down what we're building before writing application code.

- Project documentation (SPEC, SCHEMA, ROADMAP)
- Repo conventions
- `.gitignore` and base files

## Phase 1 — Project Scaffolding ✓ done

**Goal:** working Next.js app on localhost, no features yet.

- Next.js 16 with TypeScript, Tailwind 4, App Router, Turbopack
- shadcn/ui (slate base, new-york style, CSS variables)
- Folder structure (`src/app`, `src/components`, `src/lib`)
- Supabase client wrappers (browser + server) via `@supabase/ssr`
- ESLint + Prettier with Tailwind plugin
- Environment variable template
- Landing page placeholder

## Phase 2 — Auth & Multi-Tenant Foundation ← currently here

**Goal:** users can sign up, create an org, invite a colleague, and log in. Cross-org isolation enforced at the DB level.

- Supabase project provisioned (manual step by the user)
- Initial migration: `orgs`, `org_members`, `org_settings`, RLS helpers
- Sign-in via magic link (email + password as a follow-up before launch)
- Org creation flow
- Invitation flow (email-based, accept on signup)
- Settings shell (empty tabs ready for later phases)
- Protected layout (redirect if no org)

## Phase 3 — Deal Pipeline Core

**Goal:** create deals manually, move them through stages, comment, attach files. The "spreadsheet replacement" is real.

- Schema: `deals`, `comments`, `files`, `tags`, `tasks`, `funds`, `deal_team`
- Pipeline list view (filterable table)
- Deal detail page (sidebar layout: details / comments / files / tasks)
- Manual stage transitions
- Comments
- File upload to Supabase Storage
- Tags
- Owner / team management

## Phase 4 — Email Ingestion + AI Assessment

**Goal:** the magic moment. Forward an email, watch the deal appear with an assessment.

- Decision: Cloudflare Email Workers vs. Postmark Inbound (per SPEC §7)
- Inbound email webhook
- Org-routing via unique inbound address
- Email parser (subject, body, attachments)
- PDF text extraction
- Inngest setup for background jobs
- BYOK Anthropic key (encrypted in Supabase Vault)
- Two-paragraph assessment prompt + few-shot
- Comment posting with `[AI]` label
- `mail_items`, `ai_runs`, `inbound_addresses` schema

## Phase 5 — AI Chatbot + Onboarding

**Goal:** ask questions across deal history; new users get a guided start.

- Onboarding wizard (firm info, thesis, API key)
- Chatbot widget (bottom corner)
- pgvector embeddings on deal create / update
- RAG retrieval pipeline
- Streaming responses (Vercel AI SDK)
- Citations linking back to source

## Phase 6 — Reports, Tasks, Polish

**Goal:** the things that make a tool feel real.

- Pipeline funnel report
- Stage-aging report
- Activity feed (deals added per week)
- Task notifications (in-app and email)
- Full-text search (Postgres `tsvector`)
- Empty states, loading states, error states everywhere

## Phase 7 — Production Deploy

**Goal:** live for the first design partner, ready for a second customer.

- Vercel project + custom domain
- Supabase production environment
- Email forwarding live (DNS + provider config)
- Monitoring (Vercel Analytics, error reporting)
- User-facing setup docs
- First-customer migration plan (importing existing deals from incumbent tools)

## Out of Scope (Until Decided Otherwise)

See [SPEC.md §3](SPEC.md). Notable absences:

- LP communication, cap table, term sheets
- Portfolio company operations
- Generic CRM features
- Public deal-sharing pages
