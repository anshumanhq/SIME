import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT || 465);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || user;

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

  // Send in safe batches of 40 BCC recipients
  const BATCH_SIZE = 40;
  let sent = 0;

  for (let i = 0; i < uniqueEmails.length; i += BATCH_SIZE) {
    const chunk = uniqueEmails.slice(i, i + BATCH_SIZE);
    await transporter.sendMail({
      from,
      to: user, // primary To is sender so students' emails stay private in BCC
      bcc: chunk,
      subject,
      text,
      html,
    });
    sent += chunk.length;
  }

  return { sent };
}