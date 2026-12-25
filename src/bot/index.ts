import http from 'node:http';
import { createTelegramBot } from './adapters/telegram';

function requireEnv(name: string): string {
  const val = process.env[name];
  if (!val || val.trim().length === 0) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return val;
}

async function main(): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const port = Number(process.env.PORT || process.env.BOT_PORT || 3001);
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID
  );

  let telegramActive = false;
  let bot: ReturnType<typeof createTelegramBot> | null = null;

  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          telegram: telegramActive,
          whatsapp: whatsappConfigured,
        })
      );
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  // Bind health server first so Render detects the open port immediately
  await new Promise<void>((resolve) => {
    server.listen(port, '0.0.0.0', () => {
      console.log(`SIME bot health server listening on http://0.0.0.0:${port}/health`);
      resolve();
    });
  });

  if (token && token.trim().length > 0) {
    bot = createTelegramBot(token);
    await bot.launch();
    telegramActive = true;
    console.log('SIME Telegram bot worker started.');
  } else {
    console.warn('TELEGRAM_BOT_TOKEN not set; running health server only.');
  }

  const stop = (signal: string) => {
    server.close();
    if (bot) bot.stop(signal);
  };

  process.once('SIGINT', () => stop('SIGINT'));
  process.once('SIGTERM', () => stop('SIGTERM'));
}

if (require.main === module) {
  main().catch((err: unknown) => {
    console.error('Bot failed to start:', err);
    process.exit(1);
  });
}

export { requireEnv };