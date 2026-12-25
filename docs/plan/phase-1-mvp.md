# Phase 1 — MVP Core

**Duration:** 3 hafte
**Objective:** Memory ingest + search + handover portal MVP. Junior sawaal poochh sake with citation; naya member onboarding complete kar sake.

## Prerequisites

- Phase 0 complete
- P0-T06, P0-T07, P0-T08 working

## Tasks

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| P1-T01 | `POST /api/v1/memory` — create draft | P0-T06 | `src/web/app/api/memory/route.ts` | Valid payload → 201, DB + embedding | 30m | [x] |
| P1-T02 | `GET /api/v1/memory/search?q=` — vector search | P0-T03, P1-T01 | `src/web/app/api/memory/search/route.ts` | Query → 5 results + score | 45m | [x] |
| P1-T03 | `POST /api/v1/memory/:id/approve` | P0-T04 | `src/web/app/api/memory/[id]/approve/route.ts` | draft → approved + audit log | 20m | [x] |
| P1-T04 | Memory classifier — durable vs ephemeral | P0-T07 | `src/shared/ai/classify.ts` | 10 test msgs → 8/10 correct | 30m | [x] |
| P1-T05 | Memory extractor — text → `{type, entities, confidence}` | P0-T07 | `src/shared/ai/extract.ts` | JSON schema valid, conf 0–1 | 30m | [x] |
| P1-T06 | `/knowledge/search` page | P1-T02 | `src/web/app/knowledge/search/page.tsx` | Query → results + citation | 45m | [x] |
| P1-T07 | `/knowledge/:id` detail page | P1-T03 | `src/web/app/knowledge/[id]/page.tsx` | Memory + source + approve btn | 30m | [x] |
| P1-T08 | `/auth` — Supabase Auth (Google OAuth) | P0-T08 | `src/web/app/auth/page.tsx` | Login → session → dashboard | 30m | [x] |
| P1-T09 | `/clubs/:id/handover` — checklist + progress | P0-T02 | `src/web/app/clubs/[id]/handover/page.tsx` | Checklist + progress % per role | 45m | [x] |
| P1-T10 | `POST /api/v1/clubs/:id/handover/complete` | P1-T09 | `src/web/app/api/handover/route.ts` | Progress updates + audit | 20m | [x] |
| P1-T11 | Handover templates (member/core/lead) | P0-T02 | `infra/supabase/migrations/0004_handover_templates.sql` | 3 role templates seeded | 20m | [x] |
| P1-T12 | `/onboarding/:clubId` — checklist by role | P1-T11 | `src/web/app/onboarding/[clubId]/page.tsx` | Role select → checklist render | 45m | [x] |
| P1-T13 | Shared layout — nav, sidebar, role badge | P1-T08 | `src/web/app/layout.tsx` | Consistent UI | 30m | [x] |
| P1-T14 | Integration tests — memory CRUD + approve | P1-T01..T03 | `tests/integration/memory.test.ts` | 5 cases pass in CI | 45m | [x] |
| P1-T15 | Deploy to Vercel | P1-T06 | `vercel.json` | `https://sime.vercel.app` live | 30m | [x] |
| P1-T16 | Phase 1 demo (junior asks → answer + onboarding) | P1-T15 | `docs/demos/p1.md` | Demo script ready | 10m | [ ] |

## Definition of Done

- [ ] Memory create + search + approve live
- [ ] Classifier + extractor 8/10
- [ ] `/knowledge/search`, `/knowledge/:id` usable
- [ ] `/clubs/:id/handover`, `/onboarding/:clubId` usable
- [ ] Auth + RBAC enforced
- [ ] Vercel deploy live
- [ ] Integration tests green
- [ ] Phase 1 demo script

## Risks

- Vector search slow → HNSW index, top-k=5, cache
- LLM extract hallucinate → schema validation + conf threshold 0.7
- Auth misconfig → RLS test in CI
- Checklist too long → 5–7 items per role, 14-day SLA