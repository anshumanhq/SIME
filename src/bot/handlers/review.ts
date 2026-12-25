import { createServiceSupabaseClient } from '@/shared/db/client';

export interface ReviewQueueItem {
  id: string;
  title: string;
  memory_type: string;
  confidence: number;
  source: string;
  created_at: string;
}

export async function getLowConfidenceDrafts(
  clubId: string,
  maxConfidence = 0.75,
  limit = 10
): Promise<ReviewQueueItem[]> {
  const supabase = createServiceSupabaseClient();

  const { data, error } = await supabase
    .from('memories' as never)
    .select('id, title, memory_type, confidence, source, created_at')
    .eq('club_id', clubId)
    .eq('status', 'draft')
    .lte('confidence', maxConfidence)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch review queue: ${error.message}`);
  }

  return Array.isArray(data) ? (data as ReviewQueueItem[]) : [];
}