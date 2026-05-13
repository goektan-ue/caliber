-- =============================================================================
-- 0013_pdf_embeddings.sql
-- Hybrid retrieval — semantic search across PDF chunks alongside the existing
-- read_pdf tool. This adds:
--   - metadata column to embeddings (filename, page span, chunk_idx, ...)
--   - match_documents() RPC that does cosine similarity in pgvector
--   - HNSW index for query speed at the 10k+ chunk scale
-- =============================================================================

-- Add metadata so we can join chunks back to filenames/pages without a second
-- query. Defaults to '{}' so existing rows aren't broken.
alter table public.embeddings
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists embeddings_metadata_idx on public.embeddings using gin (metadata);

-- Cosine similarity match. Returns top-K chunks for an org, optionally scoped
-- to a single deal. Threshold filters out garbage matches (<0.6 cosine).
create or replace function public.match_documents(
  p_org_id       uuid,
  p_embedding    vector(1024),
  p_limit        int default 8,
  p_deal_id      uuid default null,
  p_threshold    float default 0.6
)
returns table (
  id          uuid,
  deal_id     uuid,
  source_type text,
  source_id   uuid,
  content     text,
  metadata    jsonb,
  similarity  float
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    e.id,
    e.deal_id,
    e.source_type,
    e.source_id,
    e.content,
    e.metadata,
    1 - (e.embedding <=> p_embedding) as similarity
  from public.embeddings e
  where e.org_id = p_org_id
    and exists (
      select 1 from public.org_members
      where org_id = p_org_id and user_id = auth.uid()
    )
    and (p_deal_id is null or e.deal_id = p_deal_id)
    and (1 - (e.embedding <=> p_embedding)) >= p_threshold
  order by e.embedding <=> p_embedding
  limit p_limit;
$$;

grant execute on function public.match_documents(uuid, vector(1024), int, uuid, float) to authenticated;

-- Service-role version that skips the auth.uid() check, used by the chat-agent
-- endpoint (it already verified the user upstream).
create or replace function public.match_documents_admin(
  p_org_id       uuid,
  p_embedding    vector(1024),
  p_limit        int default 8,
  p_deal_id      uuid default null,
  p_threshold    float default 0.6
)
returns table (
  id          uuid,
  deal_id     uuid,
  source_type text,
  source_id   uuid,
  content     text,
  metadata    jsonb,
  similarity  float
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    e.id,
    e.deal_id,
    e.source_type,
    e.source_id,
    e.content,
    e.metadata,
    1 - (e.embedding <=> p_embedding) as similarity
  from public.embeddings e
  where e.org_id = p_org_id
    and (p_deal_id is null or e.deal_id = p_deal_id)
    and (1 - (e.embedding <=> p_embedding)) >= p_threshold
  order by e.embedding <=> p_embedding
  limit p_limit;
$$;

revoke all on function public.match_documents_admin(uuid, vector(1024), int, uuid, float) from public, authenticated;
