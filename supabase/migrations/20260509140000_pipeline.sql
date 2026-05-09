-- =============================================================================
-- 0003_pipeline.sql
-- The deal pipeline: deals, comments, files, tags, tasks, funds, team.
-- Plus a Supabase Storage bucket for pitch decks and other deal artifacts.
--
-- Tables without org_id (comments, files, tasks, deal_tags, deal_team) gate
-- access via deal_id → deals.org_id. Slightly more verbose policies but
-- enforces isolation through the same single source of truth.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- funds
-- -----------------------------------------------------------------------------

create table public.funds (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.orgs(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

create index funds_org_id_idx on public.funds (org_id);

alter table public.funds enable row level security;

create policy "funds visible to org members"
  on public.funds for select to authenticated
  using (public.is_org_member(org_id));

create policy "funds manageable by admins"
  on public.funds for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

grant select, insert, update, delete on public.funds to authenticated;

-- -----------------------------------------------------------------------------
-- deals
-- -----------------------------------------------------------------------------

create table public.deals (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.orgs(id) on delete cascade,
  name             text not null,
  description      text,
  website          text,
  country          text,
  stage            text not null default 'lead'
                   check (stage in ('lead', 'qualified', 'due_diligence', 'negotiating', 'portfolio', 'passed')),
  status           text not null default 'active'
                   check (status in ('active', 'inactive')),
  owner_id         uuid references auth.users(id) on delete set null,
  fund_id          uuid references public.funds(id) on delete set null,
  last_activity_at timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz
);

create index deals_org_id_stage_idx         on public.deals (org_id, stage)
  where deleted_at is null;
create index deals_org_id_last_activity_idx on public.deals (org_id, last_activity_at desc)
  where deleted_at is null;
create index deals_owner_id_idx             on public.deals (owner_id)
  where deleted_at is null;

create trigger deals_set_updated_at
  before update on public.deals
  for each row execute function public.set_updated_at();

alter table public.deals enable row level security;

create policy "deals visible to org members"
  on public.deals for select to authenticated
  using (public.is_org_member(org_id));

create policy "deals manageable by org members"
  on public.deals for all to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

grant select, insert, update, delete on public.deals to authenticated;

-- -----------------------------------------------------------------------------
-- deal_team — extra members assigned to a deal beyond the owner
-- -----------------------------------------------------------------------------

create table public.deal_team (
  deal_id    uuid not null references public.deals(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deal_id, user_id)
);

alter table public.deal_team enable row level security;

create policy "deal_team visible via deal"
  on public.deal_team for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_team.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "deal_team manageable via deal"
  on public.deal_team for all to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_team.deal_id and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.deals d
      where d.id = deal_team.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.deal_team to authenticated;

-- -----------------------------------------------------------------------------
-- tags + deal_tags
-- -----------------------------------------------------------------------------

create table public.tags (
  id     uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name   text not null,
  unique (org_id, name)
);

create index tags_org_id_idx on public.tags (org_id);

alter table public.tags enable row level security;

create policy "tags visible to org members"
  on public.tags for select to authenticated
  using (public.is_org_member(org_id));

create policy "tags manageable by org members"
  on public.tags for all to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

grant select, insert, update, delete on public.tags to authenticated;

create table public.deal_tags (
  deal_id uuid not null references public.deals(id) on delete cascade,
  tag_id  uuid not null references public.tags(id) on delete cascade,
  primary key (deal_id, tag_id)
);

create index deal_tags_tag_id_idx on public.deal_tags (tag_id);

alter table public.deal_tags enable row level security;

create policy "deal_tags visible via deal"
  on public.deal_tags for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_tags.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "deal_tags manageable via deal"
  on public.deal_tags for all to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_tags.deal_id and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.deals d
      where d.id = deal_tags.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.deal_tags to authenticated;

-- -----------------------------------------------------------------------------
-- comments — markdown bodies, AI-authored ones flagged via author_type
-- -----------------------------------------------------------------------------

create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  deal_id     uuid not null references public.deals(id) on delete cascade,
  author_type text not null check (author_type in ('user', 'ai')),
  author_id   uuid references auth.users(id) on delete set null,
  body_md     text not null,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create index comments_deal_id_idx on public.comments (deal_id, created_at)
  where deleted_at is null;

alter table public.comments enable row level security;

create policy "comments visible via deal"
  on public.comments for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = comments.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "comments insertable via deal"
  on public.comments for insert to authenticated
  with check (
    exists (
      select 1 from public.deals d
      where d.id = comments.deal_id and public.is_org_member(d.org_id)
    )
    and (author_type = 'user' and author_id = auth.uid())
  );

-- A user can soft-delete only their own comments.
create policy "comments updatable by author"
  on public.comments for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

grant select, insert, update on public.comments to authenticated;

-- -----------------------------------------------------------------------------
-- files — metadata only; the bytes live in Supabase Storage
-- -----------------------------------------------------------------------------

create table public.files (
  id              uuid primary key default gen_random_uuid(),
  deal_id         uuid not null references public.deals(id) on delete cascade,
  storage_path    text not null,
  filename        text not null,
  mime_type       text,
  size_bytes      bigint,
  uploaded_by     uuid references auth.users(id) on delete set null,
  extracted_text  text,
  created_at      timestamptz not null default now()
);

create index files_deal_id_idx on public.files (deal_id, created_at desc);

alter table public.files enable row level security;

create policy "files visible via deal"
  on public.files for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = files.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "files manageable via deal"
  on public.files for all to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = files.deal_id and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.deals d
      where d.id = files.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.files to authenticated;

-- -----------------------------------------------------------------------------
-- tasks
-- -----------------------------------------------------------------------------

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  deal_id      uuid not null references public.deals(id) on delete cascade,
  assigned_to  uuid references auth.users(id) on delete set null,
  title        text not null,
  description  text,
  due_date     timestamptz,
  completed_at timestamptz,
  created_at   timestamptz not null default now()
);

create index tasks_deal_id_idx     on public.tasks (deal_id);
create index tasks_assigned_to_idx on public.tasks (assigned_to);

alter table public.tasks enable row level security;

create policy "tasks visible via deal"
  on public.tasks for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = tasks.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "tasks manageable via deal"
  on public.tasks for all to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = tasks.deal_id and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.deals d
      where d.id = tasks.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.tasks to authenticated;

-- -----------------------------------------------------------------------------
-- Storage bucket: deal-files
-- Path convention: <org_id>/<deal_id>/<filename>
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('deal-files', 'deal-files', false)
on conflict (id) do nothing;

create policy "deal-files visible to org members"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'deal-files'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.org_members where user_id = auth.uid()
    )
  );

create policy "deal-files insertable by org members"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'deal-files'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.org_members where user_id = auth.uid()
    )
  );

create policy "deal-files deletable by org members"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'deal-files'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.org_members where user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- list_org_users: pickable users for owner / assignee fields.
-- -----------------------------------------------------------------------------

create or replace function public.list_org_users(p_org_id uuid)
returns table (
  user_id      uuid,
  email        text,
  display_name text,
  role         text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select m.user_id, u.email::text, m.display_name, m.role
  from public.org_members m
  join auth.users u on u.id = m.user_id
  where m.org_id = p_org_id
    and exists (
      select 1 from public.org_members
      where org_id = p_org_id and user_id = auth.uid()
    );
$$;

grant execute on function public.list_org_users(uuid) to authenticated;
