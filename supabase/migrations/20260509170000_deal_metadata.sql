-- =============================================================================
-- 0006_deal_metadata.sql
-- Add the structured supporting fields VCs actually use: priority, sector,
-- round, deal size, NDA status, source tracking. Plus contact role + title.
--
-- Deliberately excluded: therapeutic-area / modality multi-selects (biotech
-- specific — handled by the generic tag system), phase (same), female-founder
-- toggle (single-flag diversity tracking belongs in tags, not on the deal).
-- =============================================================================

alter table public.deals
  add column priority text check (priority in ('high', 'medium', 'low')),
  add column sector text,
  add column round text,
  add column deal_size_usd numeric(15, 2),
  add column source_type text check (
    source_type in (
      'inbound_email',
      'cold_outreach',
      'conference',
      'network',
      'referral',
      'partner',
      'other'
    )
  ),
  add column source_notes text,
  add column nda_status text check (nda_status in ('not_required', 'pending', 'signed'));

create index deals_priority_idx on public.deals (priority) where deleted_at is null;
create index deals_source_type_idx on public.deals (source_type) where deleted_at is null;

alter table public.contacts
  add column title text,
  add column role text check (
    role in ('founder', 'ceo', 'cto', 'management', 'advisor', 'investor', 'other')
  );

create index contacts_role_idx on public.contacts (role);
