// src/shared/db/types.ts
export type ClubRole = 'super_admin' | 'faculty' | 'lead' | 'core' | 'member';

export interface ClubRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  batch_year: number | null;
  branch: string | null;
  telegram_id: string | null;
  whatsapp_phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemoryRow {
  id: string;
  club_id: string;
  event_id: string | null;
  title: string;
  content: string;
  memory_type: 'decision' | 'sop' | 'lesson_learned' | 'contact' | 'budget' | 'template' | 'faq' | 'general';
  durability: 'durable' | 'ephemeral';
  entities: Record<string, unknown>;
  source: 'web' | 'telegram' | 'whatsapp' | 'whatsapp_export' | 'doc_engine' | 'seed';
  source_ref: string | null;
  confidence: number;
  status: 'draft' | 'approved' | 'rejected' | 'archived';
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      clubs: { Row: ClubRow; Insert: Partial<ClubRow> & Pick<ClubRow, 'slug' | 'name'>; Update: Partial<ClubRow> };
      users: { Row: UserRow; Insert: Partial<UserRow> & Pick<UserRow, 'id' | 'email' | 'full_name'>; Update: Partial<UserRow> };
      memories: { Row: MemoryRow; Insert: Partial<MemoryRow> & Pick<MemoryRow, 'club_id' | 'title' | 'content' | 'memory_type'>; Update: Partial<MemoryRow> };
    };
    Functions: {
      match_memories: {
        Args: {
          query_embedding: number[];
          match_club_id: string;
          match_threshold?: number;
          match_count?: number;
        };
        Returns: Array<{
          id: string;
          title: string;
          content: string;
          memory_type: string;
          source: string;
          similarity: number;
        }>;
      };
    };
  };
}