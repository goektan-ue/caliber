# Caliber

AI-first dealflow management for VCs and PE firms.

Caliber automates the painful first pass of inbound deal evaluation: forward (or CC) any pitch email to your org's Caliber address, and the deal lands in your pipeline with files attached, the email archived, and a two-paragraph AI assessment ready to read.

Built around three principles:

- **Dealflow, not CRM.** Anchored to the deal, never a relationship graph.
- **Multi-tenant from day 1.** Each org sees only its own data, enforced at the database level.
- **Bring your own AI key.** You pay your tokens; we don't sit in the middle.

## Status

Pre-MVP. Phase 1 scaffold landed (Next.js + Tailwind + shadcn/ui + Supabase client). Auth and the deal pipeline come next — see [docs/ROADMAP.md](docs/ROADMAP.md).

## Documentation

- [Spec](docs/SPEC.md) — product scope, features, decisions
- [Schema](docs/SCHEMA.md) — database tables and RLS
- [Roadmap](docs/ROADMAP.md) — phased delivery plan

## Stack

Next.js · Supabase · Vercel · Anthropic · Cloudflare Email Workers (or Postmark)

## Quickstart

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
# from your Supabase project (Project Settings → API)

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available scripts

- `npm run dev` — start the dev server with Turbopack
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — ESLint check
- `npm run typecheck` — TypeScript check, no emit
- `npm run format` — Prettier write
- `npm run format:check` — Prettier check only
