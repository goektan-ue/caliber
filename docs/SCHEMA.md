# Caliber — Database Schema

Postgres on Supabase. Multi-tenant via `org_id` on every table plus Row-Level Security on top.

## Conventions

- `id` is `uuid` with `default gen_random_uuid()` everywhere
- Timestamps: `created_at` and `updated_at` as `timestamptz default now()`
- Soft delete via `deleted_at timestamptz null` on user-facing tables; hard delete elsewhere
- `org_id` is the tenant key and appears on every domain table
- Foreign keys cascade-delete by default unless noted

## Tables

### `orgs`

The tenant.

| column                 | type        | notes                                           |
| ---------------------- | ----------- | ----------------------------------------------- |
| id                     | uuid PK     |                                                 |
| name                   | text        | not null                                        |
| slug                   | text        | unique, not null; used in inbound email address |
| description            | text        | what the firm does — fed to AI as context       |
| thesis                 | text        | investment thesis — fed to AI as context        |
| created_at, updated_at | timestamptz |                                                 |

### `org_members`

Who is in which org and at what role.

| column       | type        | notes                     |
| ------------ | ----------- | ------------------------- |
| id           | uuid PK     |                           |
| org_id       | uuid        | → `orgs.id`               |
| user_id      | uuid        | → `auth.users.id`         |
| role         | text        | check (`admin`, `member`) |
| display_name | text        |                           |
| created_at   | timestamptz |                           |

Unique on (`org_id`, `user_id`).

### `org_settings`

| column                      | type        | notes                     |
| --------------------------- | ----------- | ------------------------- |
| org_id                      | uuid PK     | → `orgs.id`               |
| anthropic_api_key_encrypted | text        | stored via Supabase Vault |
| assessment_language         | text        | default `'en'`            |
| created_at, updated_at      | timestamptz |                           |

### `inbound_addresses`

Org-specific email addresses for ingestion.

| column     | type        | notes                                                      |
| ---------- | ----------- | ---------------------------------------------------------- |
| id         | uuid PK     |                                                            |
| org_id     | uuid        | → `orgs.id`                                                |
| address    | text        | unique, not null (e.g., `apollo-h7gx9k@inbox.caliber.app`) |
| is_active  | boolean     | default true                                               |
| created_at | timestamptz |                                                            |

### `funds`

Optional sub-categorization (Sevanta-style Fund 1, Fund 2, etc.).

| column     | type        | notes       |
| ---------- | ----------- | ----------- |
| id         | uuid PK     |             |
| org_id     | uuid        | → `orgs.id` |
| name       | text        | not null    |
| created_at | timestamptz |             |

### `deals`

The atomic unit of everything.

| column                             | type        | notes                                                                              |
| ---------------------------------- | ----------- | ---------------------------------------------------------------------------------- |
| id                                 | uuid PK     |                                                                                    |
| org_id                             | uuid        | → `orgs.id`                                                                        |
| name                               | text        | not null                                                                           |
| description                        | text        |                                                                                    |
| website                            | text        |                                                                                    |
| country                            | text        |                                                                                    |
| stage                              | text        | check (`lead`, `qualified`, `due_diligence`, `negotiating`, `portfolio`, `passed`) |
| status                             | text        | check (`active`, `inactive`), default `'active'`                                   |
| owner_id                           | uuid        | → `auth.users.id`                                                                  |
| fund_id                            | uuid        | → `funds.id` null                                                                  |
| last_activity_at                   | timestamptz | default `now()`                                                                    |
| created_at, updated_at, deleted_at | timestamptz |                                                                                    |

### `deal_team`

Multiple users on a deal.

| column     | type        | notes             |
| ---------- | ----------- | ----------------- |
| deal_id    | uuid        | → `deals.id`      |
| user_id    | uuid        | → `auth.users.id` |
| created_at | timestamptz |                   |

PK on (`deal_id`, `user_id`).

### `tags`

| column | type    | notes       |
| ------ | ------- | ----------- |
| id     | uuid PK |             |
| org_id | uuid    | → `orgs.id` |
| name   | text    | not null    |

Unique on (`org_id`, `name`).

### `deal_tags`

| column  | type | notes        |
| ------- | ---- | ------------ |
| deal_id | uuid | → `deals.id` |
| tag_id  | uuid | → `tags.id`  |

PK on (`deal_id`, `tag_id`).

### `comments`

Threaded discussion per deal.

| column                 | type        | notes                          |
| ---------------------- | ----------- | ------------------------------ |
| id                     | uuid PK     |                                |
| deal_id                | uuid        | → `deals.id`                   |
| author_type            | text        | check (`user`, `ai`)           |
| author_id              | uuid        | → `auth.users.id`, null for ai |
| body_md                | text        | not null, markdown             |
| created_at, deleted_at | timestamptz |                                |

### `files`

Pitch decks and other artifacts.

| column         | type        | notes                                          |
| -------------- | ----------- | ---------------------------------------------- |
| id             | uuid PK     |                                                |
| deal_id        | uuid        | → `deals.id`                                   |
| storage_path   | text        | not null, Supabase Storage path                |
| filename       | text        | not null                                       |
| mime_type      | text        |                                                |
| size_bytes     | bigint      |                                                |
| uploaded_by    | uuid        | → `auth.users.id`, null for system uploads     |
| extracted_text | text        | text extracted from PDF/DOCX for RAG, optional |
| created_at     | timestamptz |                                                |

### `mail_items`

Original emails archived per deal.

| column           | type        | notes                               |
| ---------------- | ----------- | ----------------------------------- |
| id               | uuid PK     |                                     |
| deal_id          | uuid        | → `deals.id`                        |
| message_id       | text        | RFC 5322 Message-ID                 |
| from_address     | text        |                                     |
| to_addresses     | text[]      |                                     |
| cc_addresses     | text[]      |                                     |
| subject          | text        |                                     |
| body_html        | text        |                                     |
| body_text        | text        |                                     |
| received_at      | timestamptz |                                     |
| raw_storage_path | text        | Supabase Storage; raw `.eml` backup |
| created_at       | timestamptz |                                     |

### `contacts`

People — only as deal-anchored, not standalone CRM.

| column       | type        | notes                                                                              |
| ------------ | ----------- | ---------------------------------------------------------------------------------- |
| id           | uuid PK     |                                                                                    |
| org_id       | uuid        | → `orgs.id`                                                                        |
| deal_id      | uuid        | → `deals.id` null (rare null cases like a founder appearing across multiple deals) |
| name         | text        |                                                                                    |
| email        | text        |                                                                                    |
| linkedin_url | text        |                                                                                    |
| created_at   | timestamptz |                                                                                    |

### `tasks`

Lightweight to-dos.

| column       | type        | notes                   |
| ------------ | ----------- | ----------------------- |
| id           | uuid PK     |                         |
| deal_id      | uuid        | → `deals.id`            |
| assigned_to  | uuid        | → `auth.users.id`, null |
| title        | text        | not null                |
| description  | text        |                         |
| due_date     | timestamptz |                         |
| completed_at | timestamptz |                         |
| created_at   | timestamptz |                         |

### `ai_runs`

Audit and cost tracking for every AI call.

| column            | type           | notes                                                   |
| ----------------- | -------------- | ------------------------------------------------------- |
| id                | uuid PK        |                                                         |
| org_id            | uuid           | → `orgs.id`                                             |
| deal_id           | uuid           | → `deals.id` null                                       |
| kind              | text           | check (`assessment`, `chatbot`, `tagging`, `embedding`) |
| model             | text           |                                                         |
| input_tokens      | int            |                                                         |
| output_tokens     | int            |                                                         |
| cost_estimate_usd | numeric(10, 6) |                                                         |
| error             | text           | null                                                    |
| created_at        | timestamptz    |                                                         |

### `embeddings`

For pgvector-based RAG.

| column      | type         | notes                                     |
| ----------- | ------------ | ----------------------------------------- |
| id          | uuid PK      |                                           |
| org_id      | uuid         | → `orgs.id`                               |
| deal_id     | uuid         | → `deals.id`                              |
| source_type | text         | check (`deal`, `comment`, `mail`, `file`) |
| source_id   | uuid         |                                           |
| content     | text         |                                           |
| embedding   | vector(1536) |                                           |
| created_at  | timestamptz  |                                           |

## Row-Level Security

Pattern: every domain table enables RLS, and every policy checks org membership through a helper function.

```sql
-- Helper: is the current user a member of org X?
create function is_org_member(target_org_id uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from org_members
    where org_id = target_org_id
      and user_id = auth.uid()
  );
$$;

-- Example policy on deals:
alter table deals enable row level security;

create policy "deals are visible to org members"
  on deals for select
  using (is_org_member(org_id));

create policy "deals can be inserted by org members"
  on deals for insert
  with check (is_org_member(org_id));

create policy "deals can be updated by org members"
  on deals for update
  using (is_org_member(org_id));
```

Tables that don't carry `org_id` directly (e.g., `deal_team`, `deal_tags`) join through `deal_id → deals → org_id` in their policies.

## Indexes

Initial set:

- `deals (org_id, stage)` — pipeline view
- `deals (org_id, last_activity_at desc)` — sorting
- `comments (deal_id, created_at)` — comment threads
- `files (deal_id)` — file lists
- `mail_items (deal_id, received_at)` — mail timeline
- `embeddings using ivfflat (embedding vector_cosine_ops)` — RAG queries

## Migration Strategy

- All schema changes via Supabase migrations in `/supabase/migrations`
- Numbered and timestamped, never edit a shipped migration
- RLS policies live in the same migration as the table they protect — that's the only way to keep them honest

## Tables added in later migrations

The base schema (above) was extended as features landed. Brief reference:

| Table                                              | Added in            | Purpose                                                                              |
| -------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------ |
| `contacts`                                         | 0004 email_ingest   | People extracted from inbound emails + manual adds. Multi-deal grouping by email     |
| `inbound_addresses`                                | 0004                | Per-org email-in addresses (`alpha-ventures-h7g@inbox.caliber`)                      |
| `mail_items`                                       | 0004                | Inbound emails archived per deal, `body_text` only (HTML dropped)                    |
| `ai_runs`                                          | 0004                | Usage ledger for token spend + cost estimates                                        |
| `embeddings`                                       | 0005 chat           | pgvector chunks, source_type = `deal` / `file` / `comment` / `mail`. 1024-dim Voyage |
| `notifications`                                    | 0007                | Per-user in-app notifications                                                        |
| `saved_views`                                      | 0007                | Named filter combinations, `is_shared` + `path` for scoping                          |
| `audit_log`                                        | 0007                | Append-only — every state-changing action. RLS denies UPDATE/DELETE                  |
| `custom_field_definitions` + `custom_field_values` | 0007                | Per-org custom deal fields                                                           |
| `deal_history`                                     | 0007                | Stage transitions, status changes — for the activity feed                            |
| `contact_notes`                                    | 0008                | Per-contact notes timeline                                                           |
| `deal_funds`                                       | 0011 multi_fund     | Join table replacing singular `deals.fund_id` — multiple funds per deal              |
| `match_documents` / `match_documents_admin` RPCs   | 0013 pdf_embeddings | Cosine-similarity search for the `search_documents` chat tool                        |

## New columns on existing tables

- `deals.thesis_fit_score` (int 0–100) + `thesis_fit_explanation` (text) + `thesis_scored_at` (timestamptz) — added in 0014. Scored by Claude against `orgs.thesis` on create
- `deals.priority`, `deals.sector`, `deals.round`, `deals.deal_size_usd`, `deals.nda_status`, `deals.source_type`, `deals.source_notes` — added in 0006 deal_metadata
- `org_settings.slack_webhook_url`, `org_settings.ai_*` toggles — added in 0007
- `org_settings.retention_archive_after_days`, `retention_hard_delete_after_days` — added in 0014
- `saved_views.path` — added in 0012
- `embeddings.metadata` (jsonb) — added in 0013 for storing filename/page/chunk_idx
