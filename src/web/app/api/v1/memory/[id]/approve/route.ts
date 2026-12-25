import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';

const ParamsSchema = z.object({
  id: z.string().uuid(),
});

const BodySchema = z.object({
  club_id: z.string().uuid(),
});

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
): Promise<NextResponse> {
  const paramsParsed = ParamsSchema.safeParse(context.params);
  if (!paramsParsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Invalid memory ID' } },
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

  const bodyParsed = BodySchema.safeParse(body);
  if (!bodyParsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Valid club_id is required',
          fields: bodyParsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const authHeader = req.headers.get('authorization') ?? undefined;
  const guard = await requireClubRole(authHeader, bodyParsed.data.club_id, [
    'super_admin',
    'faculty',
    'lead',
    'core',
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();

  const { data: updated, error: updateError } = await supabase
    .from('memories' as never)
    .update({
      status: 'approved',
      approved_by: guard.ctx.userId,
      approved_at: new Date().toISOString(),
    } as never)
    .eq('id', paramsParsed.data.id)
    .eq('club_id', bodyParsed.data.club_id)
    .eq('status', 'draft')
    .select('id, club_id, title, status, approved_by, approved_at')
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: updateError.message } },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Draft memory not found for this club' } },
      { status: 404 }
    );
  }

  await supabase.from('audit_logs' as never).insert({
    club_id: bodyParsed.data.club_id,
    actor_id: guard.ctx.userId,
    action: 'memory.approve',
    entity_type: 'memory',
    entity_id: paramsParsed.data.id,
    metadata: { previous_status: 'draft', new_status: 'approved' },
  } as never);

  return NextResponse.json({ data: updated });
}