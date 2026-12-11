<div align="center">

# Caliber

**AI-first dealflow management for VCs and PE firms.**

Forward a pitch email — get a deal in your pipeline with files, contacts, the email archived, and a two-paragraph AI assessment scored against your firm's thesis.

[Live demo](https://caliber-neon.vercel.app) · [Spec](docs/SPEC.md) · [Schema](docs/SCHEMA.md) · [Security](docs/SECURITY.md) · [Roadmap](docs/ROADMAP.md)

![status](https://img.shields.io/badge/status-beta-amber)
![license](https://img.shields.io/badge/license-proprietary-lightgrey)
![made with](https://img.shields.io/badge/Next.js-16-black)
![supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E)

</div>

---

## Why Caliber

VC and PE firms still triage inbound deals by hand. A junior analyst opens every pitch, reads the deck, writes a one-pager, and only then does it land in a deal-management tool — often a CRM that was never designed for this work.

Caliber inverts the order. The deal lands in the pipeline the moment the email arrives. The first comment is an AI assessment scored against the firm's written thesis. Humans take it from there.

## Three principles

- **Dealflow, not CRM.** Every feature has a deal as its anchor. No relationship graphs, no LP modules, no marketing automation.
- **Single-tenant clone-per-firm.** Each customer gets a deployed instance with their own Supabase + Vercel. Multi-tenant code stays multi-tenant (RLS everywhere), but isolation is enforced at infra level too.
- **Bring your own AI key.** Firms supply their Anthropic key in settings. Caliber never sits between users and their token spend.

## Feature surface

| Area              | What's there                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Email ingest**  | Postmark webhook → create deal, save attachments, archive body, run AI assessment in `after()`                                                                  |
| **AI assessment** | Two-paragraph evaluation per deal, scored against firm thesis (`thesis_fit_score` 0–100)                                                                        |
| **Agentic chat**  | Floating widget; Claude has 10 tools (search/get/read PDFs, propose comment, propose stage-change). Write tools are draft-only — user clicks Approve to execute |
| **RAG over PDFs** | `unpdf` text extraction → Voyage embeddings → pgvector. `search_documents` tool for semantic search across all decks                                            |
| **Pipeline**      | Lead → Qualified → DD → Negotiating → Portfolio (+ Passed). Table + Kanban views, search, stage pills, multi-fund per deal, bulk actions                        |
| **Activity feed** | `/activity` page, unified timeline across stage changes, comments, mails, files, audit. Auto-refresh 30s, filter by user                                        |
| **Contacts**      | Auto-extracted from emails + manual add. Multi-deal grouping by email. Per-contact notes timeline                                                               |
| **Saved views**   | Name filter combinations, share with org or keep private. Surfaced as pills above stage filters                                                                 |
| **Recycle bin**   | Soft-delete deals, restore from `/settings/recycle-bin`                                                                                                         |
| **Audit log**     | Append-only ledger of every state-changing action (RLS = INSERT only, no UPDATE/DELETE)                                                                         |
| **Imports**       | Bulk import from Sevanta Dealflow Excel exports. Column-mapping wizard with Stage/Owner value mappers                                                           |
| **DSGVO**         | User data export (Art. 20), admin right-to-be-forgotten (Art. 17), subprocessor list, session timeout                                                           |
| **Auth**          | Email/password + Google OAuth. Email verification optional, password reset flow                                                                                 |
| **PWA**           | Add to home screen on iOS/Android — full standalone app feel without an app store                                                                               |
| **Demo mode**     | Public `/demo` with 9 sample deals, no DB, scripted chat agent scenarios — for evaluation calls                                                                 |

## Tech stack

- **Frontend** — [Next.js 16](https://nextjs.org/) (App Router, Turbopack), TypeScript, [Tailwind 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [lucide-react](https://lucide.dev), [Recharts](https://recharts.org)
- **Backend** — [Supabase](https://supabase.com): Postgres + RLS, Auth, Storage, pgvector. Server logic lives in Next.js [Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
- **AI** — [Anthropic Claude Sonnet 4.5](https://anthropic.com) for assessments + chat (BYOK), with `cache_control` ephemeral caching
- **Embeddings** — [Voyage AI](https://voyageai.com) `voyage-3` (1024-dim) for PDF semantic search
- **PDF extraction** — [unpdf](https://github.com/unjs/unpdf) (serverless-friendly fork of pdfjs)
- **Excel imports** — [SheetJS](https://sheetjs.com) for Sevanta migration
- **Email ingestion** — [Postmark Inbound](https://postmarkapp.com) webhook (shared-secret auth)
- **Hosting** — [Vercel](https://vercel.com) for the app, Supabase Cloud (EU region) for data

## Project layout

```
caliber/
├── src/
│   ├── app/
│   │   ├── (auth)/                   Sign-in, sign-up, password reset
│   │   ├── (onboarding)/             Org creation flow
│   │   ├── (app)/                    Authenticated app
│   │   │   ├── deals/                Pipeline list, detail, new
│   │   │   ├── contacts/             Contacts list + profile
│   │   │   ├── activity/             Unified activity feed
│   │   │   ├── reports/              Pipeline analytics
│   │   │   └── settings/             Profile, org, members, AI, funds,
│   │   │                             custom fields, integrations, import,
│   │   │                             legal, audit, recycle-bin
│   │   ├── api/
│   │   │   ├── chat/                 Streaming agentic chatbot endpoint
│   │   │   ├── email/inbound/        Postmark webhook
│   │   │   └── export/deals/         CSV export
│   │   ├── demo/                     Public read-only demo
│   │   ├── auth/callback/            OAuth + invite token redemption
│   │   ├── welcome/                  Post-invite password setup
│   │   └── _archive/                 Old landing page (not routed)
│   ├── components/
│   │   ├── ui/                       shadcn primitives + StageBadge, Avatar
│   │   ├── app-shell.tsx             Auth'd app shell with sidebar
│   │   ├── demo-shell.tsx            Demo app shell
│   │   ├── chat-widget.tsx           Real agentic chat
│   │   └── demo-chat-widget.tsx      Scripted demo chat
│   ├── lib/
│   │   ├── actions/                  Server actions (deals, contacts, …)
│   │   ├── ai/                       Anthropic client, tools, embeddings,
│   │   │                             thesis-fit, memo, pdf-text
│   │   ├── audit/                    Append-only audit logger
│   │   ├── data/                     Server-side data loaders (membership)
│   │   ├── demo/                     In-memory demo dataset
│   │   ├── email/                    Inbound email parser + ingest
│   │   ├── import/                   Excel/CSV parser + column mappings
│   │   ├── supabase/                 Browser/server/admin clients
│   │   └── utils/                    Date helpers, slugify, cn
│   └── proxy.ts                      Next.js proxy (auth refresh, redirects)
├── supabase/
│   └── migrations/                   14 versioned SQL migrations
└── docs/                             Spec, schema, security, roadmap
```

## Quickstart

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env.local
# Fill: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SITE_URL

# 3. Apply migrations
# Run supabase/migrations/*.sql in order in the Supabase SQL editor.
# (Or use the CLI: `supabase db push`)

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, create your org.

### Optional env vars

| Variable                    | Required for                 | Setup                                                                                  |
| --------------------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| `SHOWCASE_MODE`             | Public demo deploys          | Set to `true` to redirect all auth-adjacent routes (`/sign-in`, `/sign-up`, etc.) to `/demo`. The deployed app then only exposes the in-memory `/demo` view — no real sign-up, no database writes possible. Leave unset for normal customer installs. |
| Anthropic key (in-app BYOK) | AI assessments, agentic chat | Paste at `/settings/ai`                                                                |
| `VOYAGE_API_KEY`            | RAG over PDFs                | https://voyageai.com → free tier 200M tokens                                           |
| `INBOUND_WEBHOOK_SECRET`    | Email ingest                 | Postmark inbound stream → `/api/email/inbound?secret=…`                                |
| Google OAuth                | Sign-in with Google          | Enable provider in Supabase Auth + Google Cloud Console                                |

## Scripts

| Command             | What it does              |
| ------------------- | ------------------------- |
| `npm run dev`       | Dev server with Turbopack |
| `npm run build`     | Production build          |
| `npm run start`     | Run the production build  |
| `npm run lint`      | ESLint                    |
| `npm run typecheck` | TypeScript                |
| `npm run format`    | Prettier (write)          |

## Security model

Detailed in [`docs/SECURITY.md`](docs/SECURITY.md). The short version:

- **Database:** RLS on every table, scoped by `org_id` via `is_org_member()` / `is_org_admin()` helpers. Service role only used in webhooks, background jobs, and the AI chat endpoint (with explicit org-scoping in every query)
- **Auth:** Supabase Auth (JWTs in HttpOnly cookies), refresh handled by `proxy.ts`. Optional Google OAuth
- **Files:** Supabase Storage bucket with per-deal RLS, 5-minute signed URLs for downloads
- **Webhooks:** Shared-secret auth on `/api/email/inbound`
- **Audit log:** Append-only — RLS denies UPDATE/DELETE for all roles. Forensic integrity for GDPR + internal review
- **AI agent:** Read tools execute directly. Write tools (`propose_*`) only draft actions — user must click Approve to execute

## Roadmap

See [`docs/ROADMAP.md`](docs/ROADMAP.md).

## License

Proprietary — all rights reserved. Source published for review and evaluation only.

---

<sub>Built by [Göktan Ünsal](https://goektan.dev) — Business Informatics student, Kiel.</sub>
