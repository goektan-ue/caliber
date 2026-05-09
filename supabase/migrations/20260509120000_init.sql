-- =============================================================================
-- 0001_init.sql
-- Initial schema: orgs, org members, org settings, plus RLS helpers.
--
-- Multi-tenant from day 1: every domain table carries org_id and is gated by
-- Row-Level Security via the is_org_member / is_org_admin helpers.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Trigger function (no table dependencies)
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- orgs
-- -----------------------------------------------------------------------------

create table public.orgs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,
  description text,
  thesis      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger orgs_set_updated_at
  before update on public.orgs
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- org_members
-- -----------------------------------------------------------------------------

create table public.org_members (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.orgs(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null check (role in ('admin', 'member')),
  display_name text,
  created_at   timestamptz not null default now(),
  unique (org_id, user_id)
);

create index org_members_user_id_idx on public.org_members (user_id);
create index org_members_org_id_idx  on public.org_members (org_id);

-- -----------------------------------------------------------------------------
-- org_settings
-- -----------------------------------------------------------------------------

create table public.org_settings (
  org_id                      uuid primary key references public.orgs(id) on delete cascade,
  anthropic_api_key_encrypted text,
  assessment_language         text not null default 'en',
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create trigger org_settings_set_updated_at
  before update on public.org_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- RLS helpers (defined after tables so SQL function bodies validate)
--
-- security definer so RLS on org_members doesn't recurse into itself.
-- -----------------------------------------------------------------------------

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.org_members
    where org_id = target_org_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_org_admin(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.org_members
    where org_id = target_org_id
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- RLS policies
-- -----------------------------------------------------------------------------

alter table public.orgs enable row level security;

create policy "orgs are visible to members"
  on public.orgs for select to authenticated
  using (public.is_org_member(id));

create policy "orgs are updatable by admins"
  on public.orgs for update to authenticated
  using (public.is_org_admin(id))
  with check (public.is_org_admin(id));

alter table public.org_members enable row level security;

create policy "members are visible to fellow org members"
  on public.org_members for select to authenticated
  using (public.is_org_member(org_id));

create policy "admins can manage members"
  on public.org_members for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

alter table public.org_settings enable row level security;

create policy "settings are visible to org members"
  on public.org_settings for select to authenticated
  using (public.is_org_member(org_id));

create policy "settings are manageable by admins"
  on public.org_settings for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

-- -----------------------------------------------------------------------------
-- Grants
-- The "Automatically expose new tables" toggle may be off; grant explicitly.
-- RLS still gates the actual rows visible to each user.
-- -----------------------------------------------------------------------------

grant select, update on public.orgs to authenticated;
grant select, insert, update, delete on public.org_members to authenticated;
grant select, insert, update, delete on public.org_settings to authenticated;

-- -----------------------------------------------------------------------------
-- create_org_with_owner: atomic onboarding
--
-- security definer so the caller can bootstrap an org before being a member.
-- Without this, the "members can manage members" policy would block the
-- caller from inserting their own first row.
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

  return v_org_id;
end;
$$;

grant execute on function public.create_org_with_owner(text, text, text, text, text)
  to authenticated;
