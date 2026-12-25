import { createServiceSupabaseClient } from '@/shared/db/client';
import { embedText } from '@/shared/ai/embed';
import { generateText } from '@/shared/ai/llm';

interface MatchedMemory {
  id: string;
  title: string;
  content: string;
  memory_type: string;
  source: string;
  similarity: number;
}

export interface AskCommandResult {
  answer: string;
  citations: Array<{ id: string; title: string; source: string; similarity: number }>;
}

export async function handleAskCommand(clubId: string, question: string): Promise<AskCommandResult> {
  const cleaned = question.trim();
  if (cleaned.length < 3) {
    return {
      answer: 'Please ask a specific question after /ask.',
      citations: [],
    };
  }

  const queryEmbedding = await embedText(cleaned);
  const supabase = createServiceSupabaseClient();

  const { data, error } = await supabase.rpc('match_memories' as never, {
    query_embedding: queryEmbedding,
    match_club_id: clubId,
    match_threshold: 0.4,
    match_count: 5,
  } as never);

  if (error) {
    throw new Error(`Vector search failed: ${error.message}`);
  }

  const matches = Array.isArray(data) ? (data as MatchedMemory[]) : [];
  if (matches.length === 0) {
    return {
      answer: 'I could not find an approved club memory for that question yet. Ask a core member or save it with /save.',
      citations: [],
    };
  }

  const contextBlock = matches
    .map((m, idx) => `[${idx + 1}] ${m.title} (${m.memory_type}, source: ${m.source})\n${m.content}`)
    .join('\n\n');

  const answer = await generateText(
    `Question: ${cleaned}\n\nApproved club memories:\n${contextBlock}\n\nAnswer concisely using ONLY the memories above. Cite bracket numbers like [1].`,
    {
      systemInstruction:
        'You are SIME, a grounded college club assistant. Never invent dates, budgets, or policies not present in the provided memories.',
      temperature: 0.1,
    }
  );

  return {
    answer,
    citations: matches.slice(0, 3).map((m) => ({
      id: m.id,
      title: m.title,
      source: m.source,
      similarity: Math.round(m.similarity * 100) / 100,
    })),
  };
}