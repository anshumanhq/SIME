import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { rankMentorMatches, type MentorCandidate } from '@/shared/match/engine';

const ParamsSchema = z.object({
  memberId: z.string().uuid(),
});

interface MemberRow {
  user_id: string;
  role: string;
  skills: string[] | null;
  interests: string[] | null;
  embedding: number[] | null;
  users?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

export async function GET(
  req: NextRequest,
  context: { params: { memberId: string } }
): Promise<NextResponse> {
  const paramsParsed = ParamsSchema.safeParse(context.params);
  if (!paramsParsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Invalid member ID' } },
      { status: 400 }
    );
  }

  const clubId = new URL(req.url).searchParams.get('club_id') ?? '';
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
    .from('club_members' as never)
    .select('user_id, role, skills, interests, embedding, users(full_name)')
    .eq('club_id', clubId);

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  const rows = Array.isArray(data) ? (data as MemberRow[]) : [];
  const menteeRow = rows.find((r) => r.user_id === paramsParsed.data.memberId);

  const candidates: MentorCandidate[] = rows
    .filter((r) => r.role === 'lead' || r.role === 'core' || r.role === 'faculty')
    .map((r) => {
      const userObj = Array.isArray(r.users) ? r.users[0] : r.users;
      return {
        userId: r.user_id,
        fullName: userObj?.full_name ?? 'Club Mentor',
        role: r.role,
        skills: r.skills ?? [],
        interests: r.interests ?? [],
        embedding: r.embedding ?? null,
      };
    });

  const menteeSkills = menteeRow?.skills ?? [];
  const menteeSkillSet = new Set(menteeSkills.map((s) => s.trim().toLowerCase()));

  const matches = rankMentorMatches(
    {
      userId: paramsParsed.data.memberId,
      skills: menteeSkills,
      interests: menteeRow?.interests ?? [],
      embedding: menteeRow?.embedding ?? null,
    },
    candidates,
    5
  ).map((m) => {
    const candidate = candidates.find((c) => c.userId === m.mentorId);
    const skillOverlap = (candidate?.skills ?? []).filter((s) =>
      menteeSkillSet.has(s.trim().toLowerCase())
    );
    return {
      senior_id: m.mentorId,
      full_name: m.fullName,
      score: m.score,
      reason: m.reasons.join(' · ') || 'Senior club member',
      skill_overlap: skillOverlap,
    };
  });

  return NextResponse.json({ member_id: paramsParsed.data.memberId, matches });
}