// src/shared/auth/guard.ts
import { createServerSupabaseClient, createServiceSupabaseClient } from '../db/client';
import type { ClubRole } from '../db/types';

export interface AuthErrorShape {
  error: {
    code: 'UNAUTHORIZED' | 'FORBIDDEN';
    message: string;
    fields?: Record<string, string>;
  };
}

export interface GuardedContext {
  userId: string;
  email: string;
  role: ClubRole;
  clubId: string;
}

export async function requireClubRole(
  bearerToken: string | undefined,
  clubId: string,
  allowedRoles: ReadonlyArray<ClubRole>
): Promise<{ ok: true; ctx: GuardedContext } | { ok: false; status: 401 | 403; body: AuthErrorShape }> {
  if (!bearerToken) {
    return {
      ok: false,
      status: 401,
      body: { error: { code: 'UNAUTHORIZED', message: 'Missing bearer token' } },
    };
  }

  const token = bearerToken.replace(/^Bearer\s+/i, '').trim();
  const userClient = createServerSupabaseClient(token);
  const { data: authData, error: authError } = await userClient.auth.getUser(token);

  if (authError || !authData.user?.email) {
    return {
      ok: false,
      status: 401,
      body: { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
    };
  }

  const serviceClient = createServiceSupabaseClient();
  const { data: membership, error: memberError } = await serviceClient
    .from('club_members' as never)
    .select('role, left_at')
    .eq('club_id', clubId)
    .eq('user_id', authData.user.id)
    .maybeSingle();

  const row = membership as { role?: ClubRole; left_at?: string | null } | null;
  if (memberError || !row || row.left_at || !row.role || !allowedRoles.includes(row.role)) {
    return {
      ok: false,
      status: 403,
      body: { error: { code: 'FORBIDDEN', message: 'Insufficient club role permissions' } },
    };
  }

  return {
    ok: true,
    ctx: {
      userId: authData.user.id,
      email: authData.user.email,
      role: row.role,
      clubId,
    },
  };
}