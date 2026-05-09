-- =============================================================================
-- 0002_invites.sql
-- Member invitations: pending_invites table + accept_invite() RPC.
--
-- Flow: an admin creates a pending_invites row and a magic-link email is sent
-- to the invitee. When they click through and authenticate, accept_invite()
-- is called server-side to atomically link them to the org.
-- =============================================================================

create table public.pending_invites (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs(id) on delete cascade,
  email       text not null,
  role        text not null check (role in ('admin', 'member')),
  token       text unique not null default gen_random_uuid()::text,
  created_by  uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  unique (org_id, email)
);

create index pending_invites_org_id_idx on public.pending_invites (org_id);
create index pending_invites_token_idx  on public.pending_invites (token);

alter table public.pending_invites enable row level security;

create policy "invites visible to org members"
  on public.pending_invites for select to authenticated
  using (public.is_org_member(org_id));

create policy "invites manageable by admins"
  on public.pending_invites for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

grant select, insert, update, delete on public.pending_invites to authenticated;

-- -----------------------------------------------------------------------------
-- accept_invite: redeem a token, link the caller to the org.
--
-- security definer because the caller isn't yet an org member, so RLS on
-- org_members would otherwise block them from inserting their own row.
-- We still verify the invite is for the caller's email before doing anything.
-- -----------------------------------------------------------------------------

create or replace function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_invite     public.pending_invites%rowtype;
  v_user_id    uuid := auth.uid();
  v_user_email text;
begin
  if v_user_id is null then
    raise exception 'must be authenticated';
  end if;

  select email into v_user_email from auth.users where id = v_user_id;

  select * into v_invite
  from public.pending_invites
  where token = p_token
    and accepted_at is null
    and expires_at > now()
    and lower(email) = lower(v_user_email)
  limit 1;

  if v_invite.id is null then
    raise exception 'invite is invalid, expired, or for a different email';
  end if;

  insert into public.org_members (org_id, user_id, role)
  values (v_invite.org_id, v_user_id, v_invite.role)
  on conflict (org_id, user_id) do nothing;

  update public.pending_invites
  set accepted_at = now()
  where id = v_invite.id;

  return v_invite.org_id;
end;
$$;

grant execute on function public.accept_invite(text) to authenticated;

-- -----------------------------------------------------------------------------
-- list_org_members: members + their emails for the settings UI.
--
-- Server-side joining auth.users would require a service role; this RPC keeps
-- everything in the user's authenticated session. The inline membership check
-- prevents reading members of an org you don't belong to.
-- -----------------------------------------------------------------------------

create or replace function public.list_org_members(p_org_id uuid)
returns table (
  id           uuid,
  user_id      uuid,
  role         text,
  display_name text,
  email        text,
  created_at   timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select m.id, m.user_id, m.role, m.display_name, u.email::text, m.created_at
  from public.org_members m
  join auth.users u on u.id = m.user_id
  where m.org_id = p_org_id
    and exists (
      select 1 from public.org_members
      where org_id = p_org_id and user_id = auth.uid()
    );
$$;

grant execute on function public.list_org_members(uuid) to authenticated;
