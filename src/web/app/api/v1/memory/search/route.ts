import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { embedText } from '@/shared/ai/embed';

const SearchQuerySchema = z.object({
  club_id: z.string().uuid(),
  q: z.string().min(2).max(500),
  limit: z.coerce.number().int().min(1).max(20).default(5),
  threshold: z.coerce.number().min(0).max(1).default(0.4),
});

interface MemorySearchResult {
  id: string;
  title: string;
  content: string;
  memory_type: string;
  source: string;
  similarity: number;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const parsed = SearchQuerySchema.safeParse({
    club_id: searchParams.get('club_id'),
    q: searchParams.get('q'),
    limit: searchParams.get('limit') ?? undefined,
    threshold: searchParams.get('threshold') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid search query parameters',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const authHeader = req.headers.get('authorization') ?? undefined;
  const guard = await requireClubRole(authHeader, parsed.data.club_id, [
    'super_admin',
    'faculty',
    'lead',
    'core',
    'member',
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  try {
    const queryEmbedding = await embedText(parsed.data.q);
    const supabase = createServiceSupabaseClient();

    const { data, error } = await supabase.rpc('match_memories' as never, {
      query_embedding: queryEmbedding,
      match_club_id: parsed.data.club_id,
      match_threshold: parsed.data.threshold,
      match_count: parsed.data.limit,
    } as never);

    if (error) {
      return NextResponse.json(
        { error: { code: 'DB_ERROR', message: error.message } },
        { status: 500 }
      );
    }

    const results = Array.isArray(data) ? (data as MemorySearchResult[]) : [];

    return NextResponse.json({
      query: parsed.data.q,
      count: results.length,
      results,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vector search failed';
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message } },
      { status: 500 }
    );
  }
}