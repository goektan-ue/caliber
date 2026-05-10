-- =============================================================================
-- 0007_advanced_features.sql
-- Notifications, saved views, audit log, custom fields, deal history.
--
-- These tables back the second wave of features: in-app notifications, saved
-- filter combinations, who-did-what audit trail, per-org custom fields, and
-- the unified activity feed (deal_history captures stage transitions and
-- status changes that the comments table can't represent).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- saved_views — filter combinations users save (private or org-shared)
-- -----------------------------------------------------------------------------

create table public.saved_views (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete cascade,
  name        text not null,
  is_shared   boolean not null default false,
  filter      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index saved_views_org_id_idx on public.saved_views (org_id);
create index saved_views_user_id_idx on public.saved_views (user_id);

alter table public.saved_views enable row level security;

create policy "saved_views own + shared visible"
  on public.saved_views for select to authenticated
  using (
    public.is_org_member(org_id) and (is_shared or user_id = auth.uid())
  );

create policy "saved_views own writable"
  on public.saved_views for all to authenticated
  using (user_id = auth.uid() and public.is_org_member(org_id))
  with check (user_id = auth.uid() and public.is_org_member(org_id));

grant select, insert, update, delete on public.saved_views to authenticated;

-- -----------------------------------------------------------------------------
-- notifications
-- -----------------------------------------------------------------------------

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index notifications_user_id_idx on public.notifications (user_id, read_at, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications visible to recipient"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

create policy "notifications updatable by recipient"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "notifications insertable by org members"
  on public.notifications for insert to authenticated
  with check (public.is_org_member(org_id));

grant select, insert, update, delete on public.notifications to authenticated;

-- -----------------------------------------------------------------------------
-- audit_log
-- -----------------------------------------------------------------------------

create table public.audit_log (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.orgs(id) on delete cascade,
  actor_id      uuid references auth.users(id) on delete set null,
  action        text not null,
  entity_type   text not null,
  entity_id     uuid,
  changes       jsonb,
  created_at    timestamptz not null default now()
);

create index audit_log_org_id_idx on public.audit_log (org_id, created_at desc);

alter table public.audit_log enable row level security;

create policy "audit_log visible to org admins"
  on public.audit_log for select to authenticated
  using (public.is_org_admin(org_id));

create policy "audit_log insertable by org members"
  on public.audit_log for insert to authenticated
  with check (public.is_org_member(org_id));

grant select, insert on public.audit_log to authenticated;

-- -----------------------------------------------------------------------------
-- custom_field_definitions + custom_field_values
-- -----------------------------------------------------------------------------

create table public.custom_field_definitions (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.orgs(id) on delete cascade,
  entity_type   text not null check (entity_type in ('deal', 'contact')),
  field_name    text not null,
  field_type    text not null check (field_type in ('text', 'number', 'date', 'select', 'boolean')),
  field_options jsonb,
  position      int not null default 0,
  created_at    timestamptz not null default now(),
  unique (org_id, entity_type, field_name)
);

create index custom_field_definitions_org_idx
  on public.custom_field_definitions (org_id, entity_type, position);

alter table public.custom_field_definitions enable row level security;

create policy "custom_fields visible to org members"
  on public.custom_field_definitions for select to authenticated
  using (public.is_org_member(org_id));

create policy "custom_fields manageable by org admins"
  on public.custom_field_definitions for all to authenticated
  using (public.is_org_admin(org_id))
  with check (public.is_org_admin(org_id));

grant select, insert, update, delete on public.custom_field_definitions to authenticated;

create table public.custom_field_values (
  id          uuid primary key default gen_random_uuid(),
  field_id    uuid not null references public.custom_field_definitions(id) on delete cascade,
  entity_id   uuid not null,
  value       text,
  created_at  timestamptz not null default now(),
  unique (field_id, entity_id)
);

create index custom_field_values_entity_idx on public.custom_field_values (entity_id);

alter table public.custom_field_values enable row level security;

create policy "custom_values visible via parent field"
  on public.custom_field_values for select to authenticated
  using (
    exists (
      select 1 from public.custom_field_definitions d
      where d.id = custom_field_values.field_id
        and public.is_org_member(d.org_id)
    )
  );

create policy "custom_values manageable via parent field"
  on public.custom_field_values for all to authenticated
  using (
    exists (
      select 1 from public.custom_field_definitions d
      where d.id = custom_field_values.field_id
        and public.is_org_member(d.org_id)
    )
  )
  with check (
    exists (
      select 1 from public.custom_field_definitions d
      where d.id = custom_field_values.field_id
        and public.is_org_member(d.org_id)
    )
  );

grant select, insert, update, delete on public.custom_field_values to authenticated;

-- -----------------------------------------------------------------------------
-- deal_history — events that aren't comments (stage changes, status, etc.)
-- -----------------------------------------------------------------------------

create table public.deal_history (
  id          uuid primary key default gen_random_uuid(),
  deal_id     uuid not null references public.deals(id) on delete cascade,
  actor_id    uuid references auth.users(id) on delete set null,
  event_type  text not null check (
    event_type in ('stage_change', 'status_change', 'created', 'archived', 'owner_change')
  ),
  from_value  text,
  to_value    text,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

create index deal_history_deal_id_idx on public.deal_history (deal_id, created_at);

alter table public.deal_history enable row level security;

create policy "deal_history visible via deal"
  on public.deal_history for select to authenticated
  using (
    exists (
      select 1 from public.deals d
      where d.id = deal_history.deal_id and public.is_org_member(d.org_id)
    )
  );

create policy "deal_history insertable via deal"
  on public.deal_history for insert to authenticated
  with check (
    exists (
      select 1 from public.deals d
      where d.id = deal_history.deal_id and public.is_org_member(d.org_id)
    )
  );

grant select, insert on public.deal_history to authenticated;

-- -----------------------------------------------------------------------------
-- AI feature flags on org_settings — opt-in toggles for the auto-* features.
-- -----------------------------------------------------------------------------

alter table public.org_settings
  add column ai_auto_assess boolean not null default true,
  add column ai_auto_tag boolean not null default false,
  add column ai_auto_enrich boolean not null default false,
  add column slack_webhook_url text;
