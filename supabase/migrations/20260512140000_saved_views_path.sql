-- =============================================================================
-- 0012_saved_views_path.sql
-- Saved views need to know which page they apply to (deals vs contacts vs
-- activity). Store as a discrete column so the UI can list applicable views
-- without scanning JSON.
-- =============================================================================

alter table public.saved_views
  add column if not exists path text not null default '/deals';

create index if not exists saved_views_path_idx on public.saved_views (org_id, path);
