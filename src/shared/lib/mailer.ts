import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT || 465);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || `SIME SAREC <${user}>`;
const baseUrl = process.env.APP_BASE_URL || 'https://sime-zeta.vercel.app';

export async function sendBccEmailBatch({
  recipients,
  subject,
  html,
  text,
}: {
  recipients: string[];
  subject: string;
  html: string;
  text: string;
}) {
  if (!user || !pass) {
    throw new Error('SMTP_USER or SMTP_PASS is missing in environment variables.');
  }

  const uniqueEmails = Array.from(new Set(recipients.map((e) => e.trim()).filter(Boolean)));
  if (uniqueEmails.length === 0) return { sent: 0 };

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  // Chhote batches + proper headers spam score kam karte hain
  const BATCH_SIZE = 25;
  let sent = 0;

  for (let i = 0; i < uniqueEmails.length; i += BATCH_SIZE) {
    const chunk = uniqueEmails.slice(i, i + BATCH_SIZE);
    await transporter.sendMail({
      from,
      to: user,
      bcc: chunk,
      replyTo: user,
      subject,
      text,
      html,
      headers: {
        'X-Mailer': 'SIME Campus Mailer',
        'X-Priority': '3',
        'Auto-Submitted': 'auto-generated',
        'List-Unsubscribe': `<mailto:${user}?subject=Unsubscribe%20SIME%20Notifications>, <${baseUrl}/feed>`,
      },
    });
    sent += chunk.length;
  }

  return { sent };
}