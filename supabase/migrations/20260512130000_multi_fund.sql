-- =============================================================================
-- 0011_multi_fund.sql
-- Multi-fund per deal. Sevanta lets you tag a deal with Fund1 + Fund2 + VentureLab
-- simultaneously; our singular `deals.fund_id` was too restrictive.
--
-- Strategy: keep `deals.fund_id` as a soft "primary fund" pointer for backward
-- compat, but introduce `deal_funds` as the canonical multi-link table.
-- =============================================================================

create table public.deal_funds (
  deal_id    uuid not null references public.deals(id) on delete cascade,
  fund_id    uuid not null references public.funds(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deal_id, fund_id)
);

create index deal_funds_fund_id_idx on public.deal_funds (fund_id);

alter table public.deal_funds enable row level security;

create policy "deal_funds visible via deal"
  on public.deal_funds for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_funds.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "deal_funds manageable via deal"
  on public.deal_funds for all to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_funds.deal_id and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.deals d
      where d.id = deal_funds.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.deal_funds to authenticated;

-- Backfill: copy existing singular fund_id assignments into the new join table.
insert into public.deal_funds (deal_id, fund_id)
select id, fund_id from public.deals
where fund_id is not null
on conflict do nothing;
