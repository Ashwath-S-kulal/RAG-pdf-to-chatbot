-- Run this script once in your Supabase Dashboard -> SQL Editor

-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Create documents table (384 dimensions for all-MiniLM-L6-v2)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(384) not null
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
  query_embedding vector(384),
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
as $$
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from public.documents
  where documents.metadata->>'user_id' = filter_user_id
  order by documents.embedding <=> query_embedding
  limit match_count;
$$;
