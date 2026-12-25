import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';

const ParamsSchema = z.object({
  id: z.string().uuid(),
});

const BodySchema = z.object({
  template_id: z.string().uuid(),
  completed_items: z.array(z.string().min(1)),
  total_items: z.number().int().min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
): Promise<NextResponse> {
  const paramsParsed = ParamsSchema.safeParse(context.params);
  if (!paramsParsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Invalid club ID' } },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid handover payload',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const authHeader = req.headers.get('authorization') ?? undefined;
  const guard = await requireClubRole(authHeader, paramsParsed.data.id, [
    'super_admin',
    'faculty',
    'lead',
    'core',
    'member',
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const uniqueCompleted = Array.from(new Set(parsed.data.completed_items));
  const progressPct = Math.min(
    100,
    Math.round((uniqueCompleted.length / parsed.data.total_items) * 100)
  );
  const completedAt = progressPct === 100 ? new Date().toISOString() : null;

  const supabase = createServiceSupabaseClient();

  const { data, error } = await supabase
    .from('handover_progress' as never)
    .upsert(
      {
        club_id: paramsParsed.data.id,
        template_id: parsed.data.template_id,
        user_id: guard.ctx.userId,
        completed_items: uniqueCompleted,
        progress_pct: progressPct,
        completed_at: completedAt,
      } as never,
      { onConflict: 'template_id,user_id' }
    )
    .select('id, club_id, template_id, progress_pct, completed_at, updated_at')
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  await supabase.from('audit_logs' as never).insert({
    club_id: paramsParsed.data.id,
    actor_id: guard.ctx.userId,
    action: 'handover.progress_update',
    entity_type: 'handover_progress',
    entity_id: parsed.data.template_id,
    metadata: { progress_pct: progressPct, completed_count: uniqueCompleted.length },
  } as never);

  return NextResponse.json({ data });
}