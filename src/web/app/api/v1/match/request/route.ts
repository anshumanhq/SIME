import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { assertMentorshipTransition, type MentorshipStatus } from '@/shared/match/state';

const RequestMatchSchema = z.object({
  club_id: z.string().uuid(),
  mentor_id: z.string().uuid(),
  topic: z.string().min(3).max(240),
});

const PatchMatchSchema = z.object({
  club_id: z.string().uuid(),
  match_id: z.string().uuid(),
  status: z.enum(['accepted', 'scheduled', 'completed', 'declined']),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = RequestMatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid mentorship request payload',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const guard = await requireClubRole(
    req.headers.get('authorization') ?? undefined,
    parsed.data.club_id,
    ['super_admin', 'faculty', 'lead', 'core', 'member']
  );
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('mentorship_matches' as never)
    .insert({
      club_id: parsed.data.club_id,
      mentee_id: guard.ctx.userId,
      mentor_id: parsed.data.mentor_id,
      topic: parsed.data.topic,
      status: 'requested',
    } as never)
    .select('id, club_id, mentee_id, mentor_id, topic, status, created_at')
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
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = PatchMatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid mentorship transition payload',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const guard = await requireClubRole(
    req.headers.get('authorization') ?? undefined,
    parsed.data.club_id,
    ['super_admin', 'faculty', 'lead', 'core', 'member']
  );
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('mentorship_matches' as never)
    .select('id, status')
    .eq('id', parsed.data.match_id)
    .eq('club_id', parsed.data.club_id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: fetchError.message } },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Mentorship match not found' } },
      { status: 404 }
    );
  }

  const currentStatus = (existing as { status: MentorshipStatus }).status;
  try {
    assertMentorshipTransition(currentStatus, parsed.data.status);
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_TRANSITION',
          message: err instanceof Error ? err.message : 'Invalid state transition',
        },
      },
      { status: 409 }
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from('mentorship_matches' as never)
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() } as never)
    .eq('id', parsed.data.match_id)
    .eq('club_id', parsed.data.club_id)
    .select('id, club_id, mentee_id, mentor_id, topic, status, updated_at')
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: updateError.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ data: updated });
}