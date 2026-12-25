// src/bot/adapters/whatsapp.ts
import { checkBotRateLimit } from '../middleware/ratelimit';
import { handleSaveCommand } from '../handlers/save';
import { handleAskCommand } from '../handlers/ask';
import { getLowConfidenceDrafts } from '../handlers/review';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export function verifyWhatsAppWebhook(
  mode: string | null,
  token: string | null,
  challenge: string | null
): { ok: boolean; challenge: string } {
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === 'subscribe' && expected && token === expected && challenge) {
    return { ok: true, challenge };
  }
  return { ok: false, challenge: '' };
}

export async function dispatchWhatsAppMessage(
  fromPhone: string,
  rawText: string,
  clubId = process.env.SIME_DEFAULT_CLUB_ID || DEFAULT_CLUB_ID
): Promise<string> {
  const rl = await checkBotRateLimit(`wa:${fromPhone}`);
  if (!rl.allowed) {
    return `Rate limit exceeded. Try again in ${rl.resetInSeconds}s.`;
  }

  const text = rawText.trim();
  if (/^\/save\b/i.test(text)) {
    const body = text.replace(/^\/save\s*/i, '').trim();
    const saved = await handleSaveCommand({ clubId, text: body, source: 'whatsapp', sourceRef: fromPhone });
    return `Saved draft #${saved.id} — "${saved.title}"`;
  }

  if (/^\/ask\b/i.test(text)) {
    const q = text.replace(/^\/ask\s*/i, '').trim();
    const res = await handleAskCommand(clubId, q);
    return res.answer;
  }

  if (/^\/review\b/i.test(text)) {
    const items = await getLowConfidenceDrafts(clubId, 0.75, 5);
    if (items.length === 0) return 'No low-confidence drafts in review queue.';
    return items.map((d, i) => `${i + 1}. #${d.id} — ${d.title}`).join('\n');
  }

  return 'Use /save <note>, /ask <question>, or /review.';
}