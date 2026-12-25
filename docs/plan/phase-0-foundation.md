# Phase 0 — Foundation

**Duration:** 2 hafte
**Objective:** Infra ready, DB schema live, pilot data extracted.

## Prerequisites

- GitHub account
- Supabase account (free)
- Vercel account (free)
- Google account (Drive + Gemini API key)
- Node 20+, Python 3.11+, Docker (optional)

## Tasks

### Bootstrap

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| B-01 | GitHub repo + git init + first commit | — | `.gitignore`, `README.md`, `LICENSE` | Push ho gaya | 15m | [x] |
| B-02 | `.gitignore` | B-01 | `.gitignore` | node_modules, .env, __pycache__, .DS_Store covered | 5m | [x] |
| B-03 | `.env.example` | B-01 | `.env.example` | Sab keys documented, no secret | 10m | [x] |
| B-04 | `docs/plan/README.md` | B-01 | `docs/plan/README.md` | Phase links + agent instructions | 10m | [x] |
| B-05 | `docs/plan/task-template.md` | B-04 | `docs/plan/task-template.md` | Template ready | 5m | [x] |
| B-06 | `docs/plan/tech-stack.md` | B-04 | `docs/plan/tech-stack.md` | Har layer + reason | 10m | [x] |
| B-07 | `docs/plan/env-vars.md` | B-04 | `docs/plan/env-vars.md` | Har var + purpose | 10m | [x] |
| B-08 | `docs/plan/risk-register.md` | B-04 | `docs/plan/risk-register.md` | 14 risks + mitigation | 15m | [x] |
| B-09 | `.github/workflows/ci.yml` | B-01 | `.github/workflows/ci.yml` | Lint + test run | 15m | [x] |
| B-10 | `README.md` full | B-01 | `README.md` | Naya dev 5 min mein samajh jaye | 15m | [x] |

### Phase 0 Tasks

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| P0-T01 | Supabase project create (Mumbai/Singapore) | B-10 | — | URL + keys `.env.local` mein | 15m | [x] |
| P0-T02 | Core DB schema — 13 tables | P0-T01 | `infra/supabase/migrations/0001_init.sql` | `\dt` mein 13 tables | 45m | [x] |
| P0-T03 | pgvector extension + embedding column (768-d) | P0-T02 | `infra/supabase/migrations/0002_vector.sql` | Vector col exists, HNSW index | 15m | [x] |
| P0-T04 | RLS policies (club-scoped read, role-based write) | P0-T02 | `infra/supabase/migrations/0003_rls.sql` | Cross-club query → 0 rows | 30m | [x] |
| P0-T05 | Seed script — 1 club, 5 users, 3 events, 10 memories | P0-T02 | `scripts/seed-dev.sh`, `infra/supabase/seed.sql` | `npm run seed` works | 30m | [x] |
| P0-T06 | `src/shared/db/` Supabase client | P0-T01 | `src/shared/db/client.ts`, `types.ts` | TS types generated | 20m | [x] |
| P0-T07 | `src/shared/ai/` embedding + LLM (Gemini) | P0-T01 | `src/shared/ai/embed.ts`, `llm.ts` | `embed("test")` → 768-d vector | 20m | [x] |
| P0-T08 | `src/shared/auth/` JWT verify + role | P0-T01 | `src/shared/auth/guard.ts` | Invalid → 401, valid → pass | 20m | [x] |
| P0-T09 | Pilot data — 20–30 memory items (STIC ya TnCC) | P0-T05 | `docs/pilot/memory-items.json` | JSON valid, 20+ items | 2h | [x] |
| P0-T10 | `docs/architecture/DATA_MODEL.md` | P0-T02 | `docs/architecture/DATA_MODEL.md` | ER + columns | 30m | [x] |
| P0-T11 | `docs/architecture/RBAC.md` | P0-T04 | `docs/architecture/RBAC.md` | 5 roles × 10 caps | 20m | [x] |
| P0-T12 | `docs/sops/memory-ingestion.md` | P0-T09 | `docs/sops/memory-ingestion.md` | Step-by-step SOP | 30m | [x] |
| P0-T13 | Local dev — docker-compose + `npm run dev` | P0-T06 | `infra/docker-compose.yml`, `package.json` | `docker compose up` + dev works | 30m | [x] |
| P0-T14 | Phase 0 demo (2 min) | P0-T01..T13 | `docs/demos/p0.md` | Demo script ready | 10m | [x] |

## Definition of Done

- [ ] Supabase live; 13 tables + pgvector + RLS applied
- [ ] Seed script works; 1 club + 10 memories visible
- [ ] Embedding + LLM wrapper works
- [ ] Pilot data: 20–30 memory items JSON
- [ ] DATA_MODEL, RBAC, memory-ingestion SOP published
- [ ] Phase 0 demo script ready

## Risks (Phase 0 specific)

- Supabase free tier limits → RLS + TTL
- Gemini rate limits → retry with backoff
- Pilot data PII → redact names/numbers
- RLS bug → test queries in CI