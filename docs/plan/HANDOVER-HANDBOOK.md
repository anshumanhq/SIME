# SIME — Handover Handbook

**System:** SAREC Institutional Memory Engine (SIME)
**College:** Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur
**Pilot Club:** SAREC Tech & Innovation Club (`sarec-stic`)

## 1. Architecture Overview

- **Web Portal (`src/web`):** Next.js 14 (App Router), TypeScript strict mode, deployed on Vercel (`bom1` Mumbai region).
- **Database (`infra/supabase`):** Supabase Postgres 15+ with `pgvector` (768-d HNSW index), Row Level Security (RLS) enabled on all 13 tables.
- **AI Layer (`src/shared/ai`):** Gemini 1.5 Flash for classification/extraction and RAG answers; `text-embedding-004` for 768-d embeddings.
- **Document Engine (`src/doc-engine`):** `docxtemplater` + `pizzip` slot-fill renderer with strict grounding validator (`grounding.ts`).
- **Chat Bot (`src/bot`):** Telegraf webhook worker with `/ask`, `/save`, `/review`, and Upstash Redis rate limiting (20 req/min).

## 2. Core User Flows

1. **Save a Memory:** Junior/core submits via `/api/v1/memory` or Telegram `/save <text>` -> saved as `draft` with 768-d embedding.
2. **Approve Memory:** Core/Lead/Faculty approves via `/knowledge/[id]` or `POST /api/v1/memory/:id/approve` -> status becomes `approved` + logged in `audit_logs`.
3. **Search Memory:** Members query `/knowledge/search` or `/ask <q>` -> cosine similarity search via `match_memories` RPC.
4. **Generate Club Doc:** Core creates draft at `/docs/generate` -> `validateDocGrounding()` checks date, venue, budget, and signatory -> approved via `POST /api/v1/docs/:id/approve`.
5. **Handover & Onboarding:** Members follow `/onboarding/[clubId]` (14-day SLA) and leads track transfer at `/clubs/[id]/handover`.

## 3. Routine Maintenance

- **Weekly:** Triage low-confidence draft memories (`status = 'draft'`, `confidence <= 0.75`).
- **Monthly:** Check Supabase DB size (<80% of 500MB free tier) and run `SELECT purge_old_audit_logs(365);` when needed.
- **Every 90 days:** Rotate `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `AUTH_SECRET`.

## 4. Rollback & Recovery

- **Bad migration:** Restore from latest Supabase point-in-time backup or revert the SQL migration in `supabase/migrations/`.
- **Bad web deploy:** Roll back to the previous deployment in Vercel Dashboard.
- **Bot spam / quota spike:** Pause the Render bot service or tighten `MAX_REQUESTS_PER_WINDOW` in `src/bot/middleware/ratelimit.ts`.