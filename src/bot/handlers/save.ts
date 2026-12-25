import { createServiceSupabaseClient } from '@/shared/db/client';
import { classifyMemory } from '@/shared/ai/classify';
import { extractMemory } from '@/shared/ai/extract';
import { embedText } from '@/shared/ai/embed';

export interface SaveCommandInput {
  clubId: string;
  text: string;
  source: 'telegram' | 'whatsapp';
  sourceRef?: string;
}

export interface SaveCommandOutput {
  id: string;
  title: string;
  durability: 'durable' | 'ephemeral';
  memoryType: string;
  confidence: number;
}

export async function handleSaveCommand(input: SaveCommandInput): Promise<SaveCommandOutput> {
  const cleaned = input.text.trim();
  if (cleaned.length < 10) {
    throw new Error('Please provide at least 10 characters after /save.');
  }

  const [classification, extraction, embedding] = await Promise.all([
    classifyMemory(cleaned),
    extractMemory(cleaned),
    embedText(cleaned),
  ]);

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('memories' as never)
    .insert({
      club_id: input.clubId,
      title: extraction.title,
      content: cleaned,
      memory_type: classification.memory_type,
      durability: classification.durability,
      entities: extraction.entities,
      source: input.source,
      source_ref: input.sourceRef ?? null,
      confidence: extraction.confidence,
      status: 'draft',
      embedding,
    } as never)
    .select('id, title, durability, memory_type, confidence')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to save draft memory.');
  }

  const row = data as {
    id: string;
    title: string;
    durability: 'durable' | 'ephemeral';
    memory_type: string;
    confidence: number;
  };

  return {
    id: row.id,
    title: row.title,
    durability: row.durability,
    memoryType: row.memory_type,
    confidence: row.confidence,
  };
}