-- =============================================================================
-- 0004_email_ingest.sql
-- Tables and helpers for inbound email + AI assessment runs.
--
-- mail_items archives the original message per deal. ai_runs tracks every
-- Anthropic call for cost/audit. inbound_addresses is the per-org address
-- used by the email webhook to route a message to the right tenant.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- inbound_addresses
-- -----------------------------------------------------------------------------

create table public.inbound_addresses (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.orgs(id) on delete cascade,
  address    text unique not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create index inbound_addresses_org_id_idx on public.inbound_addresses (org_id);

alter table public.inbound_addresses enable row level security;

create policy "inbound addresses visible to org members"
  on public.inbound_addresses for select to authenticated
  using (public.is_org_member(org_id));

create policy "inbound addresses manageable by admins"
  on public.inbound_addresses for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

grant select, insert, update, delete on public.inbound_addresses to authenticated;

-- -----------------------------------------------------------------------------
-- mail_items: archived inbound emails per deal
-- -----------------------------------------------------------------------------

create table public.mail_items (
  id              uuid primary key default gen_random_uuid(),
  deal_id         uuid not null references public.deals(id) on delete cascade,
  message_id      text,
  from_address    text,
  to_addresses    text[],
  cc_addresses    text[],
  subject         text,
  body_html       text,
  body_text       text,
  received_at     timestamptz not null default now(),
  raw_storage_path text,
  created_at      timestamptz not null default now()
);

create index mail_items_deal_id_idx on public.mail_items (deal_id, received_at desc);

alter table public.mail_items enable row level security;

create policy "mail items visible via deal"
  on public.mail_items for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = mail_items.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select on public.mail_items to authenticated;

-- -----------------------------------------------------------------------------
-- ai_runs: audit + cost tracking for every Anthropic call
-- -----------------------------------------------------------------------------

create table public.ai_runs (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.orgs(id) on delete cascade,
  deal_id           uuid references public.deals(id) on delete set null,
  kind              text not null check (kind in ('assessment', 'chatbot', 'tagging', 'embedding')),
  model             text,
  input_tokens      int,
  output_tokens     int,
  cost_estimate_usd numeric(10, 6),
  error             text,
  created_at        timestamptz not null default now()
);

create index ai_runs_org_id_idx on public.ai_runs (org_id, created_at desc);
create index ai_runs_deal_id_idx on public.ai_runs (deal_id);

alter table public.ai_runs enable row level security;

create policy "ai runs visible to org members"
  on public.ai_runs for select to authenticated
  using (public.is_org_member(org_id));

grant select on public.ai_runs to authenticated;

-- -----------------------------------------------------------------------------
-- contacts: founders / senders attached to deals
-- -----------------------------------------------------------------------------

create table public.contacts (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.orgs(id) on delete cascade,
  deal_id      uuid references public.deals(id) on delete set null,
  name         text,
  email        text,
  linkedin_url text,
  created_at   timestamptz not null default now()
);

create index contacts_org_id_idx on public.contacts (org_id);
create index contacts_deal_id_idx on public.contacts (deal_id);

alter table public.contacts enable row level security;

create policy "contacts visible to org members"
  on public.contacts for select to authenticated
  using (public.is_org_member(org_id));

create policy "contacts manageable by org members"
  on public.contacts for all to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

grant select, insert, update, delete on public.contacts to authenticated;

-- -----------------------------------------------------------------------------
-- generate_inbound_address: deterministic address from slug + random suffix
-- -----------------------------------------------------------------------------

create or replace function public.generate_inbound_address(p_slug text)
returns text
language sql
volatile
as $$
  select lower(p_slug) || '-' ||
         substr(replace(gen_random_uuid()::text, '-', ''), 1, 8) ||
         '@inbox.caliber.app';
$$;

-- -----------------------------------------------------------------------------
-- create_org_with_owner v2: now also provisions an inbound address.
-- -----------------------------------------------------------------------------

create or replace function public.create_org_with_owner(
  p_name         text,
  p_slug         text,
  p_description  text default null,
  p_thesis       text default null,
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org_id  uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'must be authenticated';
  end if;

  insert into public.orgs (name, slug, description, thesis)
  values (p_name, p_slug, p_description, p_thesis)
  returning id into v_org_id;

  insert into public.org_members (org_id, user_id, role, display_name)
  values (v_org_id, v_user_id, 'admin', p_display_name);

  insert into public.org_settings (org_id) values (v_org_id);

  insert into public.inbound_addresses (org_id, address)
  values (v_org_id, public.generate_inbound_address(p_slug));

  return v_org_id;
end;
$$;

grant execute on function public.create_org_with_owner(text, text, text, text, text)
  to authenticated;

-- -----------------------------------------------------------------------------
-- Backfill: any org without an inbound address gets one now.
-- -----------------------------------------------------------------------------

insert into public.inbound_addresses (org_id, address)
select o.id, public.generate_inbound_address(o.slug)
from public.orgs o
where not exists (
  select 1 from public.inbound_addresses where org_id = o.id
);
