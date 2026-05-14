-- =============================================================================
-- 0014_dsgvo.sql
-- Internal-tool privacy & compliance hardening:
--   - audit_log becomes append-only (forensic integrity)
--   - data retention setting on orgs (auto-delete archived deals after N days)
--   - thesis-fit columns on deals for AI scoring against firm thesis
--   - time-in-stage helpers (computed view)
-- =============================================================================

-- Audit-log immutable: keep INSERT, kill UPDATE/DELETE for non-service-role.
-- Drop in case of partial prior runs so the create blocks below succeed.
drop policy if exists "audit_log visible to org members"  on public.audit_log;
drop policy if exists "audit_log visible to org admins"   on public.audit_log;
drop policy if exists "audit_log insertable by org members" on public.audit_log;

create policy "audit_log visible to org members"
  on public.audit_log for select to authenticated
  using (public.is_org_member(org_id));

create policy "audit_log insertable by org members"
  on public.audit_log for insert to authenticated
  with check (public.is_org_member(org_id));

-- Explicitly: no update/delete policies → operations denied.

-- -----------------------------------------------------------------------------
-- Org-level data retention: optional auto-archive after N days of inactivity,
-- and hard-delete archived deals after N days. NULL = disabled.
-- -----------------------------------------------------------------------------

alter table public.org_settings
  add column if not exists retention_archive_after_days int,
  add column if not exists retention_hard_delete_after_days int;

-- -----------------------------------------------------------------------------
-- Thesis-fit score on deals — AI-derived 0..100 with explanation.
-- -----------------------------------------------------------------------------

alter table public.deals
  add column if not exists thesis_fit_score int check (thesis_fit_score is null or (thesis_fit_score between 0 and 100)),
  add column if not exists thesis_fit_explanation text,
  add column if not exists thesis_scored_at timestamptz;

create index if not exists deals_thesis_fit_idx on public.deals (org_id, thesis_fit_score desc)
  where deleted_at is null;

-- -----------------------------------------------------------------------------
-- time_in_current_stage: helper RPC that calculates days since the most recent
-- stage_change event on a deal (or since creation if no transitions).
-- -----------------------------------------------------------------------------

create or replace function public.time_in_current_stage(p_deal_id uuid)
returns int
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    extract(epoch from (now() - max(dh.created_at))) / 86400.0,
    extract(epoch from (now() - d.created_at)) / 86400.0
  )::int
  from public.deals d
  left join public.deal_history dh
    on dh.deal_id = d.id
    and dh.event_type = 'stage_change'
  where d.id = p_deal_id
    and exists (select 1 from public.org_members where org_id = d.org_id and user_id = auth.uid())
  group by d.id, d.created_at;
$$;

grant execute on function public.time_in_current_stage(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- export_user_data: returns a JSONB blob with everything the caller has authored
-- in the given org. Used by the /settings/profile "Download my data" button.
-- -----------------------------------------------------------------------------

create or replace function public.export_user_data(p_org_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_result  jsonb;
begin
  if not exists (
    select 1 from public.org_members where org_id = p_org_id and user_id = v_user_id
  ) then
    raise exception 'Not a member of this org';
  end if;

  select jsonb_build_object(
    'exported_at', now(),
    'org_id', p_org_id,
    'user_id', v_user_id,
    'profile', (
      select to_jsonb(p) from public.profiles p where p.id = v_user_id
    ),
    'deals_owned', coalesce((
      select jsonb_agg(to_jsonb(d))
      from public.deals d
      where d.org_id = p_org_id and d.owner_id = v_user_id
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'deal_id', c.deal_id, 'body_md', c.body_md, 'created_at', c.created_at
      ))
      from public.comments c
      join public.deals d on d.id = c.deal_id
      where d.org_id = p_org_id and c.author_id = v_user_id
    ), '[]'::jsonb),
    'files_uploaded', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'deal_id', f.deal_id, 'filename', f.filename, 'created_at', f.created_at
      ))
      from public.files f
      join public.deals d on d.id = f.deal_id
      where d.org_id = p_org_id and f.uploaded_by = v_user_id
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.export_user_data(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- forget_user: admin-only flow that anonymises a user's authored content and
-- removes them from the org. The audit_log gets a single record of the action;
-- we deliberately keep that record (forensic integrity) but stripped of PII.
-- -----------------------------------------------------------------------------

create or replace function public.forget_user(p_org_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller uuid := auth.uid();
begin
  if not exists (
    select 1 from public.org_members
    where org_id = p_org_id and user_id = v_caller and role = 'admin'
  ) then
    raise exception 'Only org admins may forget a user';
  end if;

  -- Strip authored content: replace author with NULL, body unchanged (it may
  -- be business-critical). Use audit_log to record the action.
  update public.comments
    set author_id = null
    where author_id = p_user_id
      and deal_id in (select id from public.deals where org_id = p_org_id);

  update public.deals
    set owner_id = null
    where owner_id = p_user_id and org_id = p_org_id;

  update public.files
    set uploaded_by = null
    where uploaded_by = p_user_id
      and deal_id in (select id from public.deals where org_id = p_org_id);

  -- Remove from team assignments and membership.
  delete from public.deal_team
    where user_id = p_user_id
      and deal_id in (select id from public.deals where org_id = p_org_id);

  delete from public.org_members where org_id = p_org_id and user_id = p_user_id;

  insert into public.audit_log (org_id, actor_id, action, entity_type, entity_id, changes)
  values (p_org_id, v_caller, 'forgot_user', 'member', p_user_id, jsonb_build_object('reason', 'gdpr_request'));
end;
$$;

grant execute on function public.forget_user(uuid, uuid) to authenticated;
