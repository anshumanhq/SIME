import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { embedText } from '@/shared/ai/embed';

const UpsertProfileSchema = z.object({
  club_id: z.string().uuid(),
  member_id: z.string().uuid().optional(),
  bio: z.string().max(2000).default(''),
  skills: z.array(z.string().min(1).max(60)).max(25).default([]),
  interests: z.array(z.string().min(1).max(60)).max(25).default([]),
});

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const clubId = searchParams.get('club_id') ?? '';
  const memberId = searchParams.get('member_id') ?? '';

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

  const targetUserId = memberId || guard.ctx.userId;
  const supabase = createServiceSupabaseClient();

  const { data, error } = await supabase
    .from('club_members' as never)
    .select('user_id, club_id, role, bio, skills, interests, updated_at')
    .eq('club_id', clubId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Member profile not found' } },
      { status: 404 }
    );
  }

  return NextResponse.json({ data });
}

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

  const parsed = UpsertProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid profile payload',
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

  const targetUserId = parsed.data.member_id ?? guard.ctx.userId;
  const isPrivileged = ['super_admin', 'faculty', 'lead'].includes(guard.ctx.role);
  if (targetUserId !== guard.ctx.userId && !isPrivileged) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'Cannot edit another member profile' } },
      { status: 403 }
    );
  }

  try {
    const profileText = [
      parsed.data.bio,
      `Skills: ${parsed.data.skills.join(', ')}`,
      `Interests: ${parsed.data.interests.join(', ')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const embedding = await embedText(profileText || 'club member');
    const supabase = createServiceSupabaseClient();

    const { data, error } = await supabase
      .from('club_members' as never)
      .update({
        bio: parsed.data.bio,
        skills: parsed.data.skills,
        interests: parsed.data.interests,
        embedding,
        updated_at: new Date().toISOString(),
      } as never)
      .eq('club_id', parsed.data.club_id)
      .eq('user_id', targetUserId)
      .select('user_id, club_id, role, bio, skills, interests, updated_at')
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: { code: 'DB_ERROR', message: error.message } },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Club membership not found' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Profile update failed';
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message } },
      { status: 500 }
    );
  }
}