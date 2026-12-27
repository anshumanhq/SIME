import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT || 465);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || `SIME SAREC <${user}>`;
const baseUrl = process.env.APP_BASE_URL || 'https://sime-zeta.vercel.app';

export interface EmailRecipient {
  email: string;
  name?: string | null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendPersonalizedEmails({
  recipients,
  subject,
  buildHtml,
  buildText,
}: {
  recipients: EmailRecipient[];
  subject: string;
  buildHtml: (recipient: EmailRecipient) => string;
  buildText: (recipient: EmailRecipient) => string;
}): Promise<{ sent: number; failed: number; errors: string[] }> {
  if (!user || !pass) {
    throw new Error('SMTP_USER or SMTP_PASS is missing in environment variables.');
  }

  // Deduplicate by lowercase email
  const seen = new Set<string>();
  const unique: EmailRecipient[] = [];
  for (const r of recipients) {
    const email = r.email?.trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    unique.push({ email, name: r.name?.trim() || null });
  }

  if (unique.length === 0) return { sent: 0, failed: 0, errors: [] };

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  // Send individually — no BCC, no "to self" — better deliverability
  for (const recipient of unique) {
    try {
      await transporter.sendMail({
        from,
        to: recipient.email,        // ← individual "To", not BCC
        replyTo: user,
        subject,
        text: buildText(recipient),
        html: buildHtml(recipient),
        headers: {
          'X-Mailer': 'SIME Campus Mailer',
          'X-Priority': '3',
          'Auto-Submitted': 'auto-generated',
          'List-Unsubscribe': `<mailto:${user}?subject=Unsubscribe%20SIME%20Notifications>, <${baseUrl}/feed>`,
        },
      });
      sent++;
    } catch (err) {
      failed++;
      const msg = err instanceof Error ? err.message : 'unknown error';
      errors.push(`${recipient.email}: ${msg}`);
      console.error(`[mailer] failed for ${recipient.email}:`, err);
    }

    // Throttle between sends — Gmail is sensitive to rapid identical patterns
    await sleep(300);
  }

  return { sent, failed, errors };
}