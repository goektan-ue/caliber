# Caliber — Security Model

This document is the single source of truth for how Caliber protects firm data. It exists for two audiences: developers extending the codebase, and customer-firm IT teams reviewing the tool for internal use.

## Threat model

Caliber is an internal tool deployed per firm (single-tenant). The main threats:

1. **Cross-org leakage** — one firm seeing another firm's deals if multi-tenant code ever runs in a shared deployment
2. **Compromised user credentials** — leaked password, session hijack
3. **Malicious or accidental destructive actions** — a user (or the AI agent) deleting deals/contacts without authorization
4. **Supply chain** — npm packages, third-party APIs
5. **Server misconfiguration** — service-role key leaking, env vars in client bundle

Below: how each is mitigated.

---

## Database — Row-Level Security

Every domain table has RLS enabled. Policies are scoped via two helper functions:

```sql
public.is_org_member(target_org_id)  -- belongs to this org
public.is_org_admin(target_org_id)   -- belongs AND role='admin'
```

Tables with `org_id` use these helpers directly. Tables without `org_id` (`comments`, `files`, `deal_tags`, etc.) gate access via the `deal_id` → `deals.org_id` join.

### Coverage

All 25 tables have RLS enabled:

```
orgs, org_members, org_settings, pending_invites, funds, deals, deal_team,
tags, deal_tags, comments, files, tasks, inbound_addresses, mail_items,
ai_runs, contacts, embeddings, saved_views, notifications, audit_log,
custom_field_definitions, custom_field_values, deal_history, contact_notes,
deal_funds
```

### Service role

The service role bypasses RLS entirely. It's used in:

| Location                    | Why                                                              |
| --------------------------- | ---------------------------------------------------------------- |
| `/api/email/inbound`        | Inbound webhook has no user session                              |
| `/api/chat` (AI agent)      | Agent needs cross-deal context; every tool re-checks `ctx.orgId` |
| `src/lib/actions/files.ts`  | Background PDF indexing has no user session                      |
| `src/lib/actions/import.ts` | Bulk inserts; admin-only check at entry                          |
| `src/lib/ai/tools.ts`       | Each tool function explicitly filters by `ctx.orgId`             |

Every service-role caller validates `org_id` before any DB access. The pattern:

```ts
const supabase = createAdminClient();
const { data: deal } = await supabase.from("deals").select("org_id").eq("id", dealId).maybeSingle();
if (!deal || deal.org_id !== ctx.orgId) return { error: "Not authorized" };
```

### Audit log — append-only

The `audit_log` table has only SELECT + INSERT policies. UPDATE and DELETE are denied for all authenticated roles. This is forensic integrity: even an org admin cannot rewrite history.

```sql
create policy "audit_log visible to org members"
  on audit_log for select to authenticated using (is_org_member(org_id));
create policy "audit_log insertable by org members"
  on audit_log for insert to authenticated with check (is_org_member(org_id));
-- No update/delete policies → operations denied.
```

---

## Auth

### Supabase Auth

- **JWT in HttpOnly cookie** — readable only by the Supabase SDK, not by client JS
- **Session refresh** — handled in `proxy.ts` before every request that needs auth
- **Password requirements** — Supabase default minimum 6 chars (we enforce 8 in server actions)
- **Email confirmation** — optional per Supabase project setting

### Google OAuth

Enabled at `/sign-in`. Requires Google Cloud OAuth client and redirect URL configured in Supabase Auth → Providers.

### Session timeout

Configured in Supabase Auth: JWT expiry + refresh-token lifetime. The default 1h JWT + 1y refresh is fine for B2B internal tools; tune in Supabase Auth settings if your compliance regime requires shorter.

### Roles

Two roles: `admin` and `member`. Defined in `org_members.role`. Server actions check role where needed (member management, import, custom fields, AI settings, integrations).

---

## File storage

Supabase Storage bucket `deal-files` with path layout:

```
{org_id}/{deal_id}/{random}-{filename}
```

RLS on `storage.objects` uses the first path segment (`storage.foldername(name)[1]`) as the org_id. Members of that org can read/write/delete.

Downloads use **5-minute signed URLs**, generated server-side via the user's authenticated Supabase client. URLs aren't shareable beyond that window without re-auth.

---

## Webhooks

`/api/email/inbound` — Postmark Inbound webhook.

- **Auth:** shared secret in `?secret=` query param, matched against `INBOUND_WEBHOOK_SECRET` env var. Anything else returns 401
- **Validation:** payload must parse as Postmark format; otherwise 400 / 422
- **Rate limiting:** none in code; Postmark's edge ensures sane volume

---

## AI agent — write controls

The agent has 10 tools, but only **read tools execute directly**. State-changing tools are draft-only:

| Tool                                                            | Behaviour                                                            |
| --------------------------------------------------------------- | -------------------------------------------------------------------- |
| `search_deals`, `get_deal`, `read_pdf`, `search_documents`, ... | Execute, return result                                               |
| `propose_comment`                                               | Returns a draft; UI renders an Approve card; user must click to save |
| `propose_stage_change`                                          | Same — never writes until user confirms                              |

There are **no delete tools**. The agent cannot remove deals, contacts, files, or comments under any circumstances.

When the user clicks Approve on a draft card, the existing user-facing server action (`createComment`, `updateDealStage`) runs — attributed to the actual user, with all the usual audit-log + activity-feed side-effects.

---

## Secrets management

| Secret                          | Where it lives                                    | Exposure                                                 |
| ------------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Vercel + .env.local                               | Public (intentional, anon-key paired)                    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + .env.local                               | Public (RLS-protected)                                   |
| `SUPABASE_SERVICE_ROLE_KEY`     | Vercel + .env.local                               | **Server-only** — never imported into a client component |
| Anthropic API key               | `org_settings.anthropic_api_key_encrypted` column | DB, BYOK per firm                                        |
| `VOYAGE_API_KEY`                | Vercel + .env.local                               | Server-only                                              |
| `INBOUND_WEBHOOK_SECRET`        | Vercel + .env.local                               | Server-only                                              |

The `createAdminClient()` factory is the only place that reads `SUPABASE_SERVICE_ROLE_KEY`. It's never imported into a file under `src/app/**/page.tsx` directly — only into server actions, route handlers, and library code that runs server-side.

---

## Input validation

- **SQL injection** — Supabase client uses parametrized queries; no string concatenation into SQL
- **XSS** — React escapes by default; no `dangerouslySetInnerHTML` outside of trusted markdown rendering
- **CSRF** — Next.js Server Actions include built-in CSRF tokens via origin checking
- **File uploads** — content type recorded, no execution context (Supabase Storage serves with `Content-Disposition: attachment`)
- **Email parsing** — done via Postmark's structured payload, not raw MIME parsing on our side

---

## GDPR / data protection

- **Subprocessor list** — at `/settings/legal`, kept in sync with `docs/SECURITY.md`
- **Data export (Art. 20)** — every user can download their authored content as JSON from `/settings/profile`
- **Right to be forgotten (Art. 17)** — admins can call `forget_user(org_id, user_id)` from `/settings/members`. Anonymises authored content, removes from org, writes one final audit-log entry
- **Data residency** — Supabase project region chosen at deploy time. EU regions available
- **Encryption at rest** — Supabase Postgres + Storage encrypted by default
- **Backups** — Supabase Pro plan = daily automated backups, point-in-time recovery within 7 days

---

## Audit checklist for IT review

```
[ ] Supabase project region is EU-* (eu-central-1, eu-west-1, ...)
[ ] Service role key set only in Vercel server-side env, never in client builds
[ ] Email confirmation enabled in Supabase Auth (Production)
[ ] Custom SMTP provider configured (Resend/SES) for production auth emails
[ ] INBOUND_WEBHOOK_SECRET set, Postmark configured with same value
[ ] Google OAuth: only your firm's domain allowed in Google Cloud OAuth consent
[ ] Daily backups confirmed in Supabase Dashboard → Database → Backups
[ ] BYOK Anthropic key paid by firm, not bundled in subscription
[ ] No subprocessors added beyond those listed in /settings/legal
```

---

## Reporting issues

Internal security issues: file a ticket with the firm's admin. For the Caliber codebase itself, contact the maintainer directly — please don't open a public GitHub issue.
