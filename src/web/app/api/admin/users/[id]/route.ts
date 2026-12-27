import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/shared/db/server';
import { createServiceSupabaseClient } from '@/shared/db/service';

const ALLOWED_ROLES = ['super_admin', 'faculty', 'lead', 'team', 'student'] as const;
const ALLOWED_STATUS = ['pending', 'verified', 'rejected', 'suspended'] as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    // 1. Verify caller session
    const authClient = await createServerSupabaseClient();
    const { data: sessionData } = await authClient.auth.getUser();
    const callerId = sessionData.user?.id;
    if (!callerId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Verify caller is verified super_admin
    const service = createServiceSupabaseClient();
    const { data: callerProfile, error: callerErr } = await service
      .from('campus_profiles')
      .select('role, verification_status')
      .eq('id', callerId)
      .maybeSingle();

    if (callerErr) throw callerErr;

    const caller = callerProfile as { role?: string; verification_status?: string } | null;
    if (caller?.role !== 'super_admin' || caller.verification_status !== 'verified') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 3. Validate body
    const body = (await request.json()) as {
      role?: string;
      verification_status?: string;
    };

    const payload: Record<string, unknown> = {};

    if (body.role !== undefined) {
      if (!ALLOWED_ROLES.includes(body.role as (typeof ALLOWED_ROLES)[number])) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      payload.role = body.role;
    }

    if (body.verification_status !== undefined) {
      if (
        !ALLOWED_STATUS.includes(body.verification_status as (typeof ALLOWED_STATUS)[number])
      ) {
        return NextResponse.json({ error: 'Invalid verification_status' }, { status: 400 });
      }
      payload.verification_status = body.verification_status;

      if (body.verification_status === 'verified') {
        payload.is_verified = true;
        payload.verified_by = callerId;
        payload.verified_at = new Date().toISOString();
      } else {
        payload.is_verified = false;
        payload.verified_by = null;
        payload.verified_at = null;
      }
    }

    if (Object.keys(payload).length === 0) {
      return NextResponse.json({ error: 'Empty patch' }, { status: 400 });
    }

    // 4. Apply update via service client (bypasses RLS safely)
    const { data, error: updateErr } = await service
      .from('campus_profiles')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    return NextResponse.json({ profile: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}