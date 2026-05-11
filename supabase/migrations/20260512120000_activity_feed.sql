-- =============================================================================
-- 0010_activity_feed.sql
-- Unified activity feed across deal_history, comments, mail_items, files, audit_log.
--
-- The feed lets any org member see what the team has been doing — stage moves,
-- new comments, incoming pitches, uploaded decks, AI runs. Mirrors Sevanta's
-- "Activity Feed" page that auto-refreshes every 30 seconds.
-- =============================================================================

-- Open up audit_log to all org members (was admin-only). Activity feed needs
-- non-admins to see deletes / role changes / membership events too.
drop policy if exists "audit_log visible to org admins" on public.audit_log;

create policy "audit_log visible to org members"
  on public.audit_log for select to authenticated
  using (public.is_org_member(org_id));

-- -----------------------------------------------------------------------------
-- activity_feed(p_org_id, p_limit, p_offset, p_actor_id)
--
-- Returns a unified, time-sorted stream of recent org activity. Event-source
-- specific columns are coalesced into a generic shape:
--
--   kind:        'stage_change' | 'comment' | 'email_in' | 'file_upload' |
--                'deal_created' | 'deal_updated' | 'audit'
--   deal_id:     fk to deals (nullable for audit events on non-deal entities)
--   actor_id:    fk to auth.users (nullable for inbound emails / system events)
--   summary:     short human-readable description
--   detail:      longer body (comment text, email subject, etc.)
--   created_at:  event timestamp
-- -----------------------------------------------------------------------------

create or replace function public.activity_feed(
  p_org_id    uuid,
  p_limit     int default 50,
  p_offset    int default 0,
  p_actor_id  uuid default null
)
returns table (
  kind         text,
  event_id     uuid,
  deal_id      uuid,
  deal_name    text,
  actor_id     uuid,
  summary      text,
  detail       text,
  from_value   text,
  to_value     text,
  created_at   timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with org_check as (
    select 1 where exists (
      select 1 from public.org_members
      where org_id = p_org_id and user_id = auth.uid()
    )
  ),
  feed as (
    -- Stage and status transitions
    select
      'stage_change'::text as kind,
      dh.id as event_id,
      dh.deal_id,
      d.name as deal_name,
      dh.actor_id,
      'changed stage'::text as summary,
      null::text as detail,
      dh.from_value,
      dh.to_value,
      dh.created_at
    from public.deal_history dh
    join public.deals d on d.id = dh.deal_id
    where d.org_id = p_org_id
      and d.deleted_at is null
      and dh.event_type = 'stage_change'

    union all

    -- Comments (human + AI)
    select
      case when c.author_id is null then 'ai_comment' else 'comment' end as kind,
      c.id as event_id,
      c.deal_id,
      d.name as deal_name,
      c.author_id as actor_id,
      case
        when c.author_id is null then 'added an AI memo'::text
        else 'added a comment'::text
      end as summary,
      left(c.body_md, 280) as detail,
      null::text as from_value,
      null::text as to_value,
      c.created_at
    from public.comments c
    join public.deals d on d.id = c.deal_id
    where d.org_id = p_org_id
      and c.deleted_at is null
      and d.deleted_at is null

    union all

    -- Inbound emails
    select
      'email_in'::text as kind,
      m.id as event_id,
      m.deal_id,
      d.name as deal_name,
      null::uuid as actor_id,
      ('email from ' || coalesce(m.from_address, 'unknown'))::text as summary,
      left(coalesce(m.subject, m.body_text, ''), 280) as detail,
      null::text as from_value,
      null::text as to_value,
      m.received_at as created_at
    from public.mail_items m
    join public.deals d on d.id = m.deal_id
    where d.org_id = p_org_id
      and d.deleted_at is null

    union all

    -- File uploads
    select
      'file_upload'::text as kind,
      f.id as event_id,
      f.deal_id,
      d.name as deal_name,
      f.uploaded_by as actor_id,
      ('uploaded ' || f.filename)::text as summary,
      null::text as detail,
      null::text as from_value,
      null::text as to_value,
      f.created_at
    from public.files f
    join public.deals d on d.id = f.deal_id
    where d.org_id = p_org_id
      and d.deleted_at is null

    union all

    -- Audit log (deletes, role changes, settings updates)
    select
      ('audit:' || al.action)::text as kind,
      al.id as event_id,
      case when al.entity_type = 'deal' then al.entity_id else null end as deal_id,
      null::text as deal_name,
      al.actor_id,
      (al.action || ' ' || al.entity_type)::text as summary,
      null::text as detail,
      null::text as from_value,
      null::text as to_value,
      al.created_at
    from public.audit_log al
    where al.org_id = p_org_id
  )
  select feed.*
  from feed, org_check
  where (p_actor_id is null or feed.actor_id = p_actor_id)
  order by feed.created_at desc
  limit p_limit
  offset p_offset;
$$;

grant execute on function public.activity_feed(uuid, int, int, uuid) to authenticated;
