// src/bot/adapters/telegram.ts
import { Telegraf } from 'telegraf';
import { checkBotRateLimit } from '../middleware/ratelimit';
import { handleSaveCommand } from '../handlers/save';
import { handleAskCommand } from '../handlers/ask';
import { getLowConfidenceDrafts } from '../handlers/review';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

function getClubId(): string {
  return process.env.SIME_DEFAULT_CLUB_ID || DEFAULT_CLUB_ID;
}

export function createTelegramBot(token: string): Telegraf {
  const bot = new Telegraf(token);

  bot.use(async (ctx, next) => {
    const userId = String(ctx.from?.id ?? ctx.chat?.id ?? 'anon');
    const rl = await checkBotRateLimit(`tg:${userId}`);
    if (!rl.allowed) {
      await ctx.reply(`Rate limit exceeded. Try again in ${rl.resetInSeconds}s.`);
      return;
    }
    await next();
  });

  bot.start(async (ctx) => {
    await ctx.reply(
      'Welcome to SIME (SAREC Institutional Memory Engine). Use /save <note>, /ask <question>, or /review.'
    );
  });

  bot.command('help', async (ctx) => {
    await ctx.reply(
      'Commands:\n/start - Welcome\n/save <text> - Save draft memory\n/ask <query> - Search club memory with citations\n/review - List low-confidence drafts'
    );
  });

  bot.command('save', async (ctx) => {
    const text = ctx.message.text.replace(/^\/save(@\w+)?\s*/i, '').trim();
    try {
      const saved = await handleSaveCommand({
        clubId: getClubId(),
        text,
        source: 'telegram',
        sourceRef: String(ctx.message.message_id),
      });
      await ctx.reply(
        `Saved draft #${saved.id} — "${saved.title}" (${saved.durability}, ${saved.memoryType}, conf ${saved.confidence})`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save draft.';
      await ctx.reply(msg);
    }
  });

  bot.command('ask', async (ctx) => {
    const q = ctx.message.text.replace(/^\/ask(@\w+)?\s*/i, '').trim();
    try {
      const res = await handleAskCommand(getClubId(), q);
      const citeText =
        res.citations.length > 0
          ? '\n\nCitations:\n' +
            res.citations
              .map((c, i) => `[${i + 1}] ${c.title} (${c.source}, ${Math.round(c.similarity * 100)}%)`)
              .join('\n')
          : '';
      await ctx.reply(`${res.answer}${citeText}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Search failed.';
      await ctx.reply(msg);
    }
  });

  bot.command('review', async (ctx) => {
    try {
      const items = await getLowConfidenceDrafts(getClubId(), 0.75, 10);
      if (items.length === 0) {
        await ctx.reply('No low-confidence drafts in review queue.');
        return;
      }
      const lines = items.map(
        (d, i) => `${i + 1}. #${d.id} — ${d.title} (${d.memory_type}, conf ${d.confidence})`
      );
      await ctx.reply(`Pending review drafts:\n${lines.join('\n')}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load review queue.';
      await ctx.reply(msg);
    }
  });

  return bot;
}