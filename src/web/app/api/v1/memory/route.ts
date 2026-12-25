import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { embedText } from '@/shared/ai/embed';

const CreateMemorySchema = z.object({
  club_id: z.string().uuid(),
  event_id: z.string().uuid().optional().nullable(),
  title: z.string().min(3).max(160),
  content: z.string().min(10).max(5000),
  memory_type: z
    .enum(['decision', 'sop', 'lesson_learned', 'contact', 'budget', 'template', 'faq', 'general'])
    .default('general'),
  durability: z.enum(['durable', 'ephemeral']).default('durable'),
  entities: z.record(z.unknown()).default({}),
  source: z
    .enum(['web', 'telegram', 'whatsapp', 'whatsapp_export', 'doc_engine', 'seed'])
    .default('web'),
  source_ref: z.string().max(300).optional().nullable(),
  confidence: z.number().min(0).max(1).default(0.9),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = CreateMemorySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid memory payload',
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
    const embedding = await embedText(`${parsed.data.title}\n\n${parsed.data.content}`);
    const supabase = createServiceSupabaseClient();

    const { data, error } = await supabase
      .from('memories' as never)
      .insert({
        ...parsed.data,
        status: 'draft',
        created_by: guard.ctx.userId,
        embedding,
      } as never)
      .select('id, club_id, title, memory_type, durability, status, confidence, created_at')
      .single();

    if (error) {
      return NextResponse.json(
        { error: { code: 'DB_ERROR', message: error.message } },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create memory draft';
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message } },
      { status: 500 }
    );
  }
}