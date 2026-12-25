# Environment Variables

`.env.example` mein sab keys honi chahiye. Real values `.env.local` (gitignored) mein.

| Key | Used By | Example | Set By | Secret? |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | web (client) | `https://xxx.supabase.co` | Admin | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web (client) | `eyJhbGci...` | Admin | No |
| `SUPABASE_SERVICE_KEY` | bot, scripts | `eyJhbGci...` | Admin | **Yes** |
| `GEMINI_API_KEY` | web, bot | `AIzaSy...` | Admin | **Yes** |
| `TELEGRAM_BOT_TOKEN` | bot | `123456:ABC-DEF...` | Bot owner | **Yes** |
| `TELEGRAM_WEBHOOK_SECRET` | bot | random 32-char | Admin | **Yes** |
| `WHATSAPP_TOKEN` | bot | `EAAx...` | Bot owner | **Yes** |
| `WHATSAPP_PHONE_ID` | bot | `123456789012345` | Bot owner | No |
| `WHATSAPP_VERIFY_TOKEN` | bot | random 32-char | Admin | **Yes** |
| `UPSTASH_REDIS_URL` | bot | `redis://default:...` | Admin | **Yes** |
| `UPSTASH_REDIS_TOKEN` | bot | `AX...` | Admin | **Yes** |
| `GOOGLE_DRIVE_FOLDER_ID` | doc-engine | `1AbC...` | Admin | No |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | doc-engine | base64 JSON | Admin | **Yes** |
| `AUTH_SECRET` | web | random 32-char | Admin | **Yes** |
| `NEXT_PUBLIC_APP_URL` | web | `https://sime.vercel.app` | Admin | No |

## Local dev setup

1. `.env.example` copy karo → `.env.local`
2. Values bharo (Supabase local ya cloud)
3. `npm run dev` — Next.js `.env.local` padhega

## Vercel + Render env

- Vercel dashboard → Project → Settings → Environment Variables
- Render / Fly.io → same vars
- Bot worker ke liye `SUPABASE_SERVICE_KEY` chahiye (service role)

## Rotation policy

- Har 90 din mein `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `AUTH_SECRET` rotate karo
- Handover ke waqt (Phase 4) sab keys transfer — `CREDENTIAL-TRANSFER.md` follow karo