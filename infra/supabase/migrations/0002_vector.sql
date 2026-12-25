-- ============================================================================
-- SIME — 0002_vector.sql
-- Enable pgvector + 768-dim Gemini text-embedding-004 column + HNSW index
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE memories
  ADD COLUMN IF NOT EXISTS embedding vector(768);

ALTER TABLE club_members
  ADD COLUMN IF NOT EXISTS profile_embedding vector(768);

-- HNSW cosine similarity index for fast top-k retrieval
CREATE INDEX IF NOT EXISTS idx_memories_embedding_hnsw
  ON memories USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_club_members_embedding_hnsw
  ON club_members USING hnsw (profile_embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- RPC helper for club-scoped vector search
CREATE OR REPLACE FUNCTION match_memories(
  query_embedding vector(768),
  match_club_id UUID,
  match_threshold FLOAT DEFAULT 0.5,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  memory_type TEXT,
  source TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    m.id,
    m.title,
    m.content,
    m.memory_type,
    m.source,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM memories m
  WHERE m.club_id = match_club_id
    AND m.status = 'approved'
    AND m.embedding IS NOT NULL
    AND 1 - (m.embedding <=> query_embedding) >= match_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
$$;