import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';

const CreateTaskSchema = z.object({
  club_id: z.string().uuid(),
  event_id: z.string().uuid().optional().nullable(),
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  assignee_id: z.string().uuid().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

const UpdateTaskSchema = z.object({
  id: z.string().uuid(),
  club_id: z.string().uuid(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']).optional(),
  assignee_id: z.string().uuid().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const clubId = searchParams.get('club_id') ?? '';
  if (!z.string().uuid().safeParse(clubId).success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Valid club_id is required' } },
      { status: 400 }
    );
  }

  const guard = await requireClubRole(req.headers.get('authorization') ?? undefined, clubId, [
    'super_admin',
    'faculty',
    'lead',
    'core',
    'member',
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('tasks' as never)
    .select('id, club_id, event_id, title, status, priority, assignee_id, due_date, created_at')
    .eq('club_id', clubId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ tasks: data ?? [] });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = CreateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid task payload',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const guard = await requireClubRole(
    req.headers.get('authorization') ?? undefined,
    parsed.data.club_id,
    ['super_admin', 'faculty', 'lead', 'core']
  );
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('tasks' as never)
    .insert({
      ...parsed.data,
      status: 'todo',
      created_by: guard.ctx.userId,
    } as never)
    .select('id, club_id, title, status, priority, created_at')
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = UpdateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid task update payload',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const guard = await requireClubRole(
    req.headers.get('authorization') ?? undefined,
    parsed.data.club_id,
    ['super_admin', 'faculty', 'lead', 'core']
  );
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('tasks' as never)
    .update({
      status: parsed.data.status,
      assignee_id: parsed.data.assignee_id,
      due_date: parsed.data.due_date,
    } as never)
    .eq('id', parsed.data.id)
    .eq('club_id', parsed.data.club_id)
    .select('id, club_id, title, status, priority, assignee_id, due_date, updated_at')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Task not found' } },
      { status: 404 }
    );
  }

  await supabase.from('audit_logs' as never).insert({
    club_id: parsed.data.club_id,
    actor_id: guard.ctx.userId,
    action: 'task.update',
    entity_type: 'task',
    entity_id: parsed.data.id,
    metadata: { status: parsed.data.status ?? null },
  } as never);

  return NextResponse.json({ data });
}