-- =============================================================================
-- 0009_scale.sql
-- Performance + scalability for orgs with thousands of deals and contacts.
--
-- Adds trigram (pg_trgm) indexes on the columns we search with ILIKE so the
-- planner can use an index instead of a sequential scan once a table grows
-- past a few hundred rows.
-- =============================================================================

create extension if not exists pg_trgm;

-- Deals: name + description are searched with ilike from the search palette
-- and the deals list. trgm GIN indexes turn those into index scans.
create index if not exists deals_name_trgm_idx
  on public.deals using gin (name gin_trgm_ops)
  where deleted_at is null;

create index if not exists deals_description_trgm_idx
  on public.deals using gin (description gin_trgm_ops)
  where deleted_at is null;

-- Contacts: name, email, title are all searchable.
create index if not exists contacts_name_trgm_idx
  on public.contacts using gin (name gin_trgm_ops);

create index if not exists contacts_email_trgm_idx
  on public.contacts using gin (email gin_trgm_ops);

create index if not exists contacts_title_trgm_idx
  on public.contacts using gin (title gin_trgm_ops);

-- Comments: body_md is searched by the command palette.
create index if not exists comments_body_trgm_idx
  on public.comments using gin (body_md gin_trgm_ops)
  where deleted_at is null;

-- Mail items: from_address and to_addresses are queried per-contact for
-- the email-history view on contact profiles.
create index if not exists mail_items_from_idx on public.mail_items (from_address);
create index if not exists mail_items_to_idx on public.mail_items using gin (to_addresses);
create index if not exists mail_items_cc_idx on public.mail_items using gin (cc_addresses);

-- -----------------------------------------------------------------------------
-- deal_stats: compute pipeline aggregates at the DB level so /reports doesn't
-- pull every row over the wire just to count them.
-- -----------------------------------------------------------------------------

create or replace function public.deal_stats(p_org_id uuid)
returns table (
  stage              text,
  count              bigint,
  avg_age_days       numeric,
  total_size_usd     numeric
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    stage,
    count(*) as count,
    avg(extract(epoch from (now() - last_activity_at)) / 86400.0)::numeric(10, 1) as avg_age_days,
    coalesce(sum(deal_size_usd), 0)::numeric as total_size_usd
  from public.deals
  where org_id = p_org_id
    and deleted_at is null
    and exists (
      select 1 from public.org_members
      where org_id = p_org_id and user_id = auth.uid()
    )
  group by stage;
$$;

grant execute on function public.deal_stats(uuid) to authenticated;

create or replace function public.deals_weekly(p_org_id uuid, p_weeks int default 12)
returns table (
  week_start  date,
  count       bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with weeks as (
    select generate_series(
      date_trunc('week', now()) - (p_weeks - 1) * interval '1 week',
      date_trunc('week', now()),
      interval '1 week'
    )::date as week_start
  )
  select
    w.week_start,
    count(d.id) as count
  from weeks w
  left join public.deals d
    on d.org_id = p_org_id
    and d.deleted_at is null
    and date_trunc('week', d.created_at)::date = w.week_start
  where exists (
    select 1 from public.org_members
    where org_id = p_org_id and user_id = auth.uid()
  )
  group by w.week_start
  order by w.week_start;
$$;

grant execute on function public.deals_weekly(uuid, int) to authenticated;
