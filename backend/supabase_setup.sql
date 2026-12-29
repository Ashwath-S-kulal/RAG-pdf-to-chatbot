-- Run this script once in your Supabase Dashboard -> SQL Editor
--
-- If you previously created public.documents with vector(384)
-- (from all-MiniLM-L6-v2), uncomment the two DROP lines below once
-- to migrate cleanly to vector(768) for Gemini gemini-embedding-001.
-- Existing 384-dim chunks cannot be mixed with 768-dim chunks and must
-- be re-uploaded after migrating.
--
-- drop function if exists public.match_documents(vector(384), int, text);
-- drop table if exists public.documents;

-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Create documents table (768 dimensions for gemini-embedding-001)
-- Note: pgvector HNSW indexes support up to 2000 dimensions for vector,
-- so 768 keeps high accuracy, fast search, and low storage/RAM usage.
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(768) not null
);

-- 3. Lock down table with RLS (backend uses SUPABASE_SERVICE_ROLE_KEY)
alter table public.documents enable row level security;

-- 4. Indexes for fast vector search and per-user/document filtering
create index if not exists documents_embedding_idx
  on public.documents
  using hnsw (embedding vector_cosine_ops);

create index if not exists documents_user_id_idx
  on public.documents ((metadata->>'user_id'));

create index if not exists documents_document_id_idx
  on public.documents ((metadata->>'document_id'));

-- 5. Similarity search RPC function (always scoped to one user)
create or replace function public.match_documents(
  query_embedding vector(768),
  match_count int default 5,
  filter_user_id text default null
)
returns table (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language sql
stable
set search_path = public, extensions
as $$
  select
    d.id,
    d.content,
    d.metadata,
    1 - (d.embedding <=> query_embedding) as similarity
  from public.documents d
  where filter_user_id is not null
    and d.metadata->>'user_id' = filter_user_id
  order by d.embedding <=> query_embedding
  limit match_count;
$$;

-- 6. Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
