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

## Phase 2 — Auth & Multi-Tenant Foundation ✓ done

**Goal:** users can sign up, create an org, invite a colleague, and log in. Cross-org isolation enforced at the DB level.

- Supabase project provisioned (manual step by the user)
- Initial migration: `orgs`, `org_members`, `org_settings`, RLS helpers
- Sign-in via magic link (email + password as a follow-up before launch)
- Org creation flow
- Invitation flow (email-based, accept on signup)
- Settings shell (empty tabs ready for later phases)
- Protected layout (redirect if no org)

## Phase 3 — Deal Pipeline Core ✓ done

**Goal:** create deals manually, move them through stages, comment, attach files. The "spreadsheet replacement" is real.

- Schema: `deals`, `comments`, `files`, `tags`, `tasks`, `funds`, `deal_team`
- Pipeline list view (filterable table)
- Deal detail page (sidebar layout: details / comments / files / tasks)
- Manual stage transitions
- Comments
- File upload to Supabase Storage
- Tags
- Owner / team management

## Phase 4 — Email Ingestion + AI Assessment ✓ code complete · awaits external setup

**Goal:** the magic moment. Forward an email, watch the deal appear with an assessment.

- ✓ Inbound email webhook at `/api/email/inbound` (Postmark format)
- ✓ Org-routing via unique inbound address (auto-provisioned per org)
- ✓ Email parser (subject, body, attachments, sender)
- ✓ PDF passed directly to Claude as document content (no separate parser)
- ✓ Background AI assessment via `after()` so the webhook responds in <1s
- ✓ BYOK Anthropic key (`/settings/ai`)
- ✓ Two-paragraph assessment prompt with org thesis as system context
- ✓ Comment posting with `[AI]` label and `ai_runs` audit
- ✓ `mail_items`, `ai_runs`, `inbound_addresses`, `contacts` schema

**Awaits:** a Postmark inbound (or Cloudflare Email Workers) account, the
`INBOUND_WEBHOOK_SECRET` env var, and the inbound address mapped to the
deployed `/api/email/inbound?secret=…` URL.

## Phase 5 — AI Chatbot + Onboarding ✓ partial · RAG follow-up

**Goal:** ask questions across deal history; new users get a guided start.

- ✓ Onboarding form (firm info, thesis); API key in settings
- ✓ Chatbot widget bottom-right of every authenticated page
- ✓ Streaming responses straight from the Anthropic SDK
- ✓ pgvector + `embeddings` table provisioned (V1 chat doesn't query it)
- ⏳ Embedding generation on deal create/update — follow-up
- ⏳ Vector retrieval replacing the deal-list-stuffing context — follow-up
- ⏳ Citations linking back to source deals — follow-up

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
