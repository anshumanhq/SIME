# Tech Stack

## Layers

| Layer | Tool | Reason | Free Tier Limit |
|---|---|---|---|
| Web | Next.js 14 (App Router) | Fast, Vercel deploy | 100GB bandwidth |
| Hosting (web) | Vercel | Zero-config Next.js | Hobby plan |
| DB | Supabase Postgres | pgvector + Auth + RLS in one | 500MB |
| Vector | pgvector (HNSW index) | No extra service | Shared with DB |
| Cache + Rate Limit | Upstash Redis | Serverless KV | 10k cmd/day |
| Bot (Telegram) | Telegraf (Node) | Simple webhook | Unlimited |
| Bot (WhatsApp) | WhatsApp Cloud API | Official, free tier | 1k conversations/day |
| LLM | Gemini 1.5 Flash | Free tier, 768-d embed | 15 RPM |
| Embeddings | Gemini text-embedding-004 | Same API key | 1500 RPD |
| Doc render | docxtemplater + pdf-lib | Local, no service | Free |
| Storage | Google Drive API | 15GB free, familiar | 15GB |
| CI | GitHub Actions | Free for public repos | 2000 min/month |
| Auth | Supabase Auth (Google OAuth) | Built-in, no separate service | Unlimited MAU |

## Why not alternatives

- **Not Firebase:** vector search nahi hai; Supabase mein pgvector built-in hai.
- **Not Pinecone/Weaviate:** free tier chhota, extra service = extra cost/complexity.
- **Not OpenAI:** Gemini free tier zyada generous for MVP.
- **Not Twilio WhatsApp:** Cloud API direct free hai, Twilio paid.
- **Not MongoDB:** relational data (clubs, members, handovers) ke liye Postgres better.

## Node + Python versions

- Node 20 LTS
- Python 3.11+ (sirf `scripts/export-wa-chat.py` ke liye)

## Docker

- `docker-compose.yml` mein Postgres 16 + pgvector local dev ke liye
- Production Supabase use karega, Docker sirf local