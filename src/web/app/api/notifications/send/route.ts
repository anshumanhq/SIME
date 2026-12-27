import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { sendBccEmailBatch } from '@/shared/lib/mailer';

// nodemailer only works on Node.js runtime (not Edge).
export const runtime = 'nodejs';
export const maxDuration = 60;

const BASE_URL = process.env.APP_BASE_URL || 'https://sime-zeta.vercel.app';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      kind,
      subject,
      message,
      linkPath,
      authorId,
      refId,
      senderId,
    } = body as {
      kind: 'community_post' | 'follower_post' | 'admin_broadcast';
      subject: string;
      message: string;
      linkPath?: string;
      authorId?: string;
      refId?: string;
      senderId?: string;
    };

    if (!kind || !subject?.trim() || !message?.trim()) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
    }

    // Auth: either matching WEBHOOK_SECRET header OR valid senderId in DB
    const webhookSecret = req.headers.get('x-webhook-secret');
    const isWebhook = Boolean(
      process.env.WEBHOOK_SECRET && webhookSecret === process.env.WEBHOOK_SECRET
    );

    const supabase = createServiceSupabaseClient();

    if (!isWebhook) {
      if (!senderId) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
      }
      const { data: sender } = await supabase
        .from('campus_profiles')
        .select('role, verification_status')
        .eq('id', senderId)
        .maybeSingle();

      if (!sender || sender.verification_status !== 'verified') {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }
      if (kind === 'admin_broadcast' && sender.role !== 'super_admin') {
        return NextResponse.json({ error: 'Super Admin only.' }, { status: 403 });
      }
      if (
        kind === 'community_post' &&
        !['super_admin', 'faculty', 'lead', 'team'].includes(sender.role)
      ) {
        return NextResponse.json({ error: 'Power users only.' }, { status: 403 });
      }
    }

    // ============================================================
    // Resolve recipient user IDs
    // ============================================================
    let targetIds: string[] = [];

    if (kind === 'community_post' || kind === 'admin_broadcast') {
      const { data: users } = await supabase
        .from('campus_profiles')
        .select('id')
        .eq('verification_status', 'verified')
        .eq('email_notifications_enabled', true);

      targetIds = (users ?? []).map((u) => u.id).filter((id) => id !== authorId);
    } else if (kind === 'follower_post' && authorId) {
      const { data: followers } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('following_id', authorId);

      const followerIds = (followers ?? []).map((f) => f.follower_id);
      if (followerIds.length > 0) {
        const { data: verifiedFollowers } = await supabase
          .from('campus_profiles')
          .select('id')
          .in('id', followerIds)
          .eq('verification_status', 'verified')
          .eq('email_notifications_enabled', true);

        targetIds = (verifiedFollowers ?? []).map((u) => u.id);
      }
    }

    if (targetIds.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, note: 'No eligible recipients.' });
    }

    // ============================================================
    // Fetch emails via RPC — bypasses GoTrue listUsers NULL-column bug
    // ============================================================
    const { data: recipientRows, error: rpcErr } = await supabase.rpc(
      'get_verified_recipient_emails',
      { target_ids: targetIds }
    );
    if (rpcErr) throw rpcErr;

    const emails = ((recipientRows ?? []) as Array<{ id: string; email: string }>)
      .map((r) => r.email)
      .filter(Boolean);

    if (emails.length === 0) {
      return NextResponse.json({
        ok: true,
        sent: 0,
        note: 'Recipients found but no emails resolved.',
      });
    }

    const preview = message.trim().slice(0, 260) + (message.trim().length > 260 ? '...' : '');
    const fullUrl = linkPath ? `${BASE_URL}${linkPath}` : `${BASE_URL}/feed`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">${subject}</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-wrap;">${preview}</p>
        <p style="margin-top: 20px;">
          <a href="${fullUrl}" style="display: inline-block; background: #1d4ed8; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-size: 14px; font-weight: 600;">
            Read more on SIME
          </a>
        </p>
        <hr style="margin: 24px 0; border: none; border-top: 1px solid #e2e8f0;" />
        <p style="font-size: 11px; color: #64748b;">
          SIME — SAREC Mirzapur Campus Social · Sent to verified members.
        </p>
      </div>
    `;

    const { sent } = await sendBccEmailBatch({
      recipients: emails,
      subject,
      text: `${preview}\n\nRead more: ${fullUrl}`,
      html,
    });

    await supabase.from('notification_logs').insert({
      kind,
      subject,
      body_preview: preview,
      link_url: fullUrl,
      recipients_count: sent,
      sent_by: senderId ?? authorId ?? null,
      ref_id: refId ?? null,
      status: 'sent',
    });

    return NextResponse.json({ ok: true, sent });
  } catch (err) {
    console.error('Notification send error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send notification.' },
      { status: 500 }
    );
  }
}