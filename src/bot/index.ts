import http from 'node:http';
import { createTelegramBot } from './adapters/telegram';
import { verifyWhatsAppWebhook, dispatchWhatsAppMessage } from './adapters/whatsapp';

async function main(): Promise<void> {
  const port = Number(process.env.PORT || process.env.BOT_PORT || 3001);
  const hasTelegram = Boolean(process.env.TELEGRAM_BOT_TOKEN);
  const hasWhatsApp = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);

  // 1. Declare server BEFORE calling server.listen()
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (req.method === 'GET' && url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, telegram: hasTelegram, whatsapp: hasWhatsApp }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/whatsapp') {
      const challenge = verifyWhatsAppWebhook(url.searchParams);
      if (challenge !== null) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(challenge);
        return;
      }
      res.writeHead(403).end('Forbidden');
      return;
    }

    if (req.method === 'POST' && url.pathname === '/whatsapp') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        await dispatchWhatsAppMessage(body);
        res.writeHead(200).end('OK');
      } catch {
        res.writeHead(400).end('Bad Request');
      }
      return;
    }

    res.writeHead(404).end('Not Found');
  });

  // 2. Bind to 0.0.0.0 on Render's PORT immediately (non-blocking)
  server.listen(port, '0.0.0.0', () => {
    console.log(`SIME bot health server listening on http://0.0.0.0:${port}/health`);
  });

  // 3. Start Telegram bot after server is listening
  if (hasTelegram) {
    const bot = createTelegramBot();
    await bot.launch();
    console.log('Telegram bot started');
  } else {
    console.log('TELEGRAM_BOT_TOKEN not set; skipping Telegram bot launch');
  }
}

main().catch((err: unknown) => {
  console.error('Bot failed to start:', err);
  process.exit(1);
});