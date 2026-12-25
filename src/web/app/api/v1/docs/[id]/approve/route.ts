import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClubRole } from '@/shared/auth/guard';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { renderPdfSummary } from '@/doc-engine/render';
import { uploadToGoogleDrive } from '@/shared/drive/upload';

const ParamsSchema = z.object({
  id: z.string().uuid(),
});

const BodySchema = z.object({
  club_id: z.string().uuid(),
  drive_file_id: z.string().min(1).optional(),
  drive_url: z.string().url().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
): Promise<NextResponse> {
  const paramsParsed = ParamsSchema.safeParse(context.params);
  if (!paramsParsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Invalid document ID' } },
      { status: 400 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 }
    );
  }

  const parsed = BodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid approval payload',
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
  ]);
  if (!guard.ok) {
    return NextResponse.json(guard.body, { status: guard.status });
  }

  const supabase = createServiceSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from('documents' as never)
    .select('id, doc_type, title, payload, status')
    .eq('id', paramsParsed.data.id)
    .eq('club_id', parsed.data.club_id)
    .in('status', ['draft', 'pending_approval'])
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: fetchError.message } },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Draft or pending document not found' } },
      { status: 404 }
    );
  }

  const docRow = existing as {
    id: string;
    doc_type: string;
    title: string;
    payload: Record<string, string | number | boolean | undefined> | null;
  };

  let driveFileId = parsed.data.drive_file_id ?? null;
  let driveUrl = parsed.data.drive_url ?? null;

  if (!driveUrl && process.env.GOOGLE_DRIVE_ACCESS_TOKEN) {
    const pdfBuffer = await renderPdfSummary(docRow.title, {
      doc_type: docRow.doc_type,
      ...(docRow.payload ?? {}),
    });
    const uploaded = await uploadToGoogleDrive({
      fileName: `${docRow.doc_type}-${docRow.id}.pdf`,
      mimeType: 'application/pdf',
      content: pdfBuffer,
    });
    driveFileId = uploaded.fileId;
    driveUrl = uploaded.webViewLink;
  }

  const { data: updated, error: updateError } = await supabase
    .from('documents' as never)
    .update({
      status: 'approved',
      approved_by: guard.ctx.userId,
      approved_at: new Date().toISOString(),
      drive_file_id: driveFileId,
      drive_url: driveUrl,
    } as never)
    .eq('id', paramsParsed.data.id)
    .eq('club_id', parsed.data.club_id)
    .select('id, club_id, doc_type, title, status, drive_url, approved_by, approved_at')
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: { code: 'DB_ERROR', message: updateError.message } },
      { status: 500 }
    );
  }

  await supabase.from('audit_logs' as never).insert({
    club_id: parsed.data.club_id,
    actor_id: guard.ctx.userId,
    action: 'document.approve',
    entity_type: 'document',
    entity_id: paramsParsed.data.id,
    metadata: {
      new_status: 'approved',
      drive_url: driveUrl,
    },
  } as never);

  return NextResponse.json({ data: updated });
}