import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { validateDocGrounding } from '@/doc-engine/grounding';

const GenerateDocSchema = z.object({
  club_id: z.string().uuid(),
  event_id: z.string().uuid().optional().nullable(),
  doc_type: z.enum(['permission_letter', 'budget_sheet', 'event_report', 'approval_note']),
  title: z.string().min(3).max(200),
  payload: z.object({
    event_date: z.string().optional(),
    venue: z.string().optional(),
    budget_estimated: z.number().nonnegative().optional(),
    signatory: z.string().optional(),
    notes: z.string().optional(),
  }),
});

const DEFAULT_GROUNDING_REF = {
  allowed_venues: ['Seminar Hall B', 'CS Lab 1', 'Auditorium', 'Conference Room'],
  max_budget_inr: 50000,
  allowed_signatories: ['Dr. R. K. Mishra', 'Aarav Verma'],
  min_lead_days: 0,
};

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

  const parsed = GenerateDocSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid document generation payload',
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
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const grounding = validateDocGrounding(parsed.data.payload, DEFAULT_GROUNDING_REF);
  if (!grounding.valid) {
    return NextResponse.json(
      {
        error: {
          code: 'GROUNDING_FAILED',
          message: 'Document failed grounding validation',
          fields: { grounding_flags: grounding.flags.map((f) => f.message) },
        },
        grounding_flags: grounding.flags,
      },
      { status: 422 }
    );
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('documents' as never)
    .insert({
      club_id: parsed.data.club_id,
      event_id: parsed.data.event_id ?? null,
      doc_type: parsed.data.doc_type,
      title: parsed.data.title,
      payload: parsed.data.payload,
      grounding_flags: grounding.flags,
      status: 'draft',
      created_by: guard.ctx.userId,
    } as never)
    .select('id, club_id, doc_type, title, status, created_at')
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: error.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ data, grounding_flags: grounding.flags }, { status: 201 });
}