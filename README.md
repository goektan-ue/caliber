# Caliber

AI-first dealflow management for VCs and PE firms.

Caliber automates the painful first pass of inbound deal evaluation: forward (or CC) any pitch email to your org's Caliber address, and the deal lands in your pipeline with files attached, the email archived, and a two-paragraph AI assessment ready to read.

Built around three principles:

- **Dealflow, not CRM.** Anchored to the deal, never a relationship graph.
- **Multi-tenant from day 1.** Each org sees only its own data, enforced at the database level.
- **Bring your own AI key.** You pay your tokens; we don't sit in the middle.

## Status

Pre-MVP. Currently in Phase 0 (specification). See [docs/ROADMAP.md](docs/ROADMAP.md) for what's next.

## Documentation

- [Spec](docs/SPEC.md) — product scope, features, decisions
- [Schema](docs/SCHEMA.md) — database tables and RLS
- [Roadmap](docs/ROADMAP.md) — phased delivery plan

## Stack

Next.js · Supabase · Vercel · Anthropic · Cloudflare Email Workers (or Postmark)

## Quickstart

Lands with the Phase 1 scaffold.
