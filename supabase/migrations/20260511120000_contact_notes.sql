-- =============================================================================
-- 0008_contact_notes.sql
-- Notes / journal entries attached to contacts. Same shape as comments on
-- deals: markdown body, author, timestamps, soft delete.
-- =============================================================================

create table public.contact_notes (
  id         uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  author_id  uuid references auth.users(id) on delete set null,
  body_md    text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index contact_notes_contact_id_idx
  on public.contact_notes (contact_id, created_at)
  where deleted_at is null;

alter table public.contact_notes enable row level security;

create policy "contact_notes visible via contact"
  on public.contact_notes for select to authenticated
  using (
    exists (
      select 1 from public.contacts c
      where c.id = contact_notes.contact_id and public.is_org_member(c.org_id)
    )
  );

create policy "contact_notes insertable via contact"
  on public.contact_notes for insert to authenticated
  with check (
    exists (
      select 1 from public.contacts c
      where c.id = contact_notes.contact_id and public.is_org_member(c.org_id)
    )
    and author_id = auth.uid()
  );

create policy "contact_notes updatable by author"
  on public.contact_notes for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy "contact_notes deletable by author or admin"
  on public.contact_notes for delete to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1 from public.contacts c
      where c.id = contact_notes.contact_id and public.is_org_admin(c.org_id)
    )
  );

grant select, insert, update, delete on public.contact_notes to authenticated;
