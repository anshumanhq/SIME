import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/shared/db/client';
import { sendPersonalizedEmails, type EmailRecipient } from '@/shared/lib/mailer';

export const runtime = 'nodejs';
export const maxDuration = 60;

const BASE_URL = process.env.APP_BASE_URL || 'https://sime-zeta.vercel.app';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function firstName(name?: string | null): string {
  if (!name) return '';
  return name.trim().split(/\s+/)[0] ?? '';
}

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

    // Auth: matching WEBHOOK_SECRET header OR valid senderId in DB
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
    // Resolve recipient IDs + names
    // ============================================================
    let targetIds: string[] = [];
    const nameMap = new Map<string, string | null>();

    if (kind === 'community_post' || kind === 'admin_broadcast') {
      const { data: users } = await supabase
        .from('campus_profiles')
        .select('id, full_name')
        .eq('verification_status', 'verified')
        .eq('email_notifications_enabled', true);

      for (const u of users ?? []) {
        nameMap.set(u.id, (u.full_name as string | null) ?? null);
        if (u.id !== authorId) targetIds.push(u.id);
      }
    } else if (kind === 'follower_post' && authorId) {
      const { data: followers } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('following_id', authorId);

      const followerIds = (followers ?? []).map((f) => f.follower_id);
      if (followerIds.length > 0) {
        const { data: verifiedFollowers } = await supabase
          .from('campus_profiles')
          .select('id, full_name')
          .in('id', followerIds)
          .eq('verification_status', 'verified')
          .eq('email_notifications_enabled', true);

        for (const u of verifiedFollowers ?? []) {
          nameMap.set(u.id, (u.full_name as string | null) ?? null);
          targetIds.push(u.id);
        }
      }
    }

    if (targetIds.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, note: 'No eligible recipients.' });
    }

    // ============================================================
    // Fetch emails via RPC (bypasses GoTrue listUsers bug)
    // ============================================================
    const { data: recipientRows, error: rpcErr } = await supabase.rpc(
      'get_verified_recipient_emails',
      { target_ids: targetIds }
    );
    if (rpcErr) throw rpcErr;

    const recipients: EmailRecipient[] = ((recipientRows ?? []) as Array<{
      id: string;
      email: string;
    }>)
      .map((r) => ({
        email: r.email,
        name: nameMap.get(r.id) ?? null,
      }))
      .filter((r) => Boolean(r.email));

    if (recipients.length === 0) {
      return NextResponse.json({
        ok: true,
        sent: 0,
        note: 'Recipients found but no emails resolved.',
      });
    }

    // ============================================================
    // Per-kind metadata
    // ============================================================
    const kindMeta: Record<
      'community_post' | 'follower_post' | 'admin_broadcast',
      { badge: string; accent: string; heading: string }
    > = {
      community_post: {
        badge: 'OFFICIAL COMMUNITY UPDATE',
        accent: '#1d4ed8',
        heading: 'New Announcement on SIME Community',
      },
      admin_broadcast: {
        badge: 'CAMPUS ADMIN NOTICE',
        accent: '#b45309',
        heading: 'Important Notice from Administration',
      },
      follower_post: {
        badge: 'CAMPUS FEED UPDATE',
        accent: '#0f766e',
        heading: 'New Post from Someone You Follow',
      },
    };

    const meta = kindMeta[kind];
    const cleanSubject = subject.trim();
    const preview =
      message.trim().slice(0, 320) + (message.trim().length > 320 ? '...' : '');
    const fullUrl = linkPath ? `${BASE_URL}${linkPath}` : `${BASE_URL}/feed`;
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    // ============================================================
    // Builders — call per recipient for personalization
    // ============================================================
    const buildHtml = (recipient: EmailRecipient): string => {
      const fname = firstName(recipient.name);
      const greeting = fname ? `Hello ${escapeHtml(fname)},` : 'Hello,';

      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cleanSubject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f172a;padding:20px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <span style="font-size:18px;font-weight:700;letter-spacing:0.5px;color:#ffffff;">SIME</span>
                    <span style="font-size:12px;color:#cbd5e1;display:block;margin-top:2px;">Samrat Ashok Rajkiya Engineering College, Mirzapur</span>
                  </td>
                  <td align="right" style="font-size:11px;color:#94a3b8;white-space:nowrap;">${dateLabel}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Badge & Title -->
          <tr>
            <td style="padding:28px 28px 16px 28px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${meta.accent}18;color:${meta.accent};font-size:10px;font-weight:700;letter-spacing:0.6px;">
                ${meta.badge}
              </span>
              <h1 style="margin:12px 0 6px 0;font-size:20px;line-height:1.35;color:#0f172a;">
                ${escapeHtml(cleanSubject)}
              </h1>
              <p style="margin:0;font-size:13px;color:#64748b;">
                ${meta.heading}
              </p>
            </td>
          </tr>

          <!-- Greeting + Message Body -->
          <tr>
            <td style="padding:0 28px 24px 28px;">
              <p style="margin:0 0 12px 0;font-size:14px;color:#0f172a;font-weight:600;">${greeting}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border-left:4px solid ${meta.accent};border-radius:6px;">
                <tr>
                  <td style="padding:16px 18px;font-size:14px;line-height:1.65;color:#1e293b;white-space:pre-wrap;">${escapeHtml(preview)}</td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:22px;">
                <tr>
                  <td style="border-radius:8px;background-color:${meta.accent};">
                    <a href="${escapeHtml(fullUrl)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                      View Full Post on SIME &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:16px 0 0 0;font-size:12px;color:#64748b;word-break:break-all;">
                If the button does not work, copy and open this link:<br />
                <a href="${escapeHtml(fullUrl)}" style="color:${meta.accent};text-decoration:underline;">${escapeHtml(fullUrl)}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;font-size:11px;line-height:1.6;color:#64748b;">
              You are receiving this email because you are a verified member of the <strong>SIME Campus Network</strong> at Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur.<br />
              If this email landed in Spam, please mark it as <strong>&ldquo;Not spam&rdquo;</strong> to receive future campus updates directly in your inbox.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    };

    const buildText = (recipient: EmailRecipient): string => {
      const fname = firstName(recipient.name);
      const greeting = fname ? `Hello ${fname},` : 'Hello,';
      return [
        `SIME — Samrat Ashok Rajkiya Engineering College, Mirzapur`,
        `[${meta.badge}]`,
        ``,
        greeting,
        ``,
        cleanSubject,
        `${'-'.repeat(Math.min(cleanSubject.length, 48))}`,
        preview,
        ``,
        `View full post: ${fullUrl}`,
        ``,
        `Date: ${dateLabel}`,
        `You are receiving this because you are a verified member of SIME Campus Network.`,
      ].join('\n');
    };

    // ============================================================
    // Send — individual, personalized, throttled
    // ============================================================
    const { sent, failed, errors } = await sendPersonalizedEmails({
      recipients,
      subject: cleanSubject,
      buildHtml,
      buildText,
    });

    await supabase.from('notification_logs').insert({
      kind,
      subject: cleanSubject,
      body_preview: preview,
      link_url: fullUrl,
      recipients_count: sent,
      sent_by: senderId ?? authorId ?? null,
      ref_id: refId ?? null,
      status: failed > 0 ? 'partial' : 'sent',
      error_message: errors.length > 0 ? errors.slice(0, 5).join('; ') : null,
    });

    return NextResponse.json({ ok: true, sent, failed });
  } catch (err) {
    console.error('Notification send error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send notification.' },
      { status: 500 }
    );
  }
}