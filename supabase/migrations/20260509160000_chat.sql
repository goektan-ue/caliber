-- =============================================================================
-- 0005_chat.sql
-- pgvector + embeddings table for the AI chatbot's RAG retrieval.
--
-- V1 chat uses a simple deal-list context (no retrieval). This schema is in
-- place so we can add embedding generation incrementally without another
-- migration sprint when RAG goes in.
-- =============================================================================

create extension if not exists vector;

create table public.embeddings (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.orgs(id) on delete cascade,
  deal_id     uuid references public.deals(id) on delete cascade,
  source_type text not null check (source_type in ('deal', 'comment', 'mail', 'file')),
  source_id   uuid,
  content     text,
  -- 1024-dim is a fit for Voyage AI (voyage-3-large) and OpenAI text-embedding-3-small
  -- with the dimensions parameter. Adjust here if we settle on a different model.
  embedding   vector(1024),
  created_at  timestamptz not null default now()
);

create index embeddings_org_id_idx  on public.embeddings (org_id);
create index embeddings_deal_id_idx on public.embeddings (deal_id);
create index embeddings_embedding_idx
  on public.embeddings using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

alter table public.embeddings enable row level security;

create policy "embeddings visible to org members"
  on public.embeddings for select to authenticated
  using (public.is_org_member(org_id));

create policy "embeddings manageable by org members"
  on public.embeddings for all to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

grant select, insert, update, delete on public.embeddings to authenticated;
