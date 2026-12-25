# Phase 3 — Scale

**Duration:** 3 hafte
**Objective:** Senior-junior matching + task tracker + audit/analytics.

## Prerequisites

- Phase 2 complete
- Member profiles exist (users + members tables)

## Tasks

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| P3-T01 | Profile schema + API `/api/v1/profiles` | P1-T08 | `src/web/app/api/profiles/route.ts` | Profile save + embed | 30m | [ ] |
| P3-T02 | Matching engine — cosine similarity + filters | P3-T01, P0-T03 | `src/shared/match/engine.ts` | Top-5 matches + score | 45m | [x] |
| P3-T03 | `GET /api/v1/match/:memberId` | P3-T02 | `src/web/app/api/match/route.ts` | 5 matches + reasons | 20m | [x] |
| P3-T04 | `/people/mentors` — request UI | P3-T03 | `src/web/app/people/mentors/page.tsx` | Request → accept → scheduled | 45m | [ ] |
| P3-T05 | Mentorship state machine | P3-T04 | `src/shared/match/state.ts` | Transitions validated | 30m | [x] |
| P3-T06 | Task tracker schema + API `/api/v1/tasks` | P0-T02 | `src/web/app/api/tasks/route.ts` | CRUD + owner + due + status | 30m | [x] |
| P3-T07 | Task templates per event type | P3-T06 | `infra/supabase/migrations/0005_task_templates.sql` | 3 templates seeded | 20m | [x] |
| P3-T08 | `/tasks/board` — kanban | P3-T06 | `src/web/app/tasks/board/page.tsx` | Drag → status update | 1h | [x] |
| P3-T09 | Auto event report draft | P3-T06, P2-T02 | `src/doc-engine/auto-report.ts` | Event end → report draft | 30m | [x] |
| P3-T10 | Audit log table + write on mutation | P0-T02 | `infra/supabase/migrations/0006_audit.sql` | Har create/update/approve logged | 20m | [x] |
| P3-T11 | `/admin/audit` — filter + paginate | P3-T10 | `src/web/app/admin/audit/page.tsx` | Filter by user/action/date | 30m | [x] |
| P3-T12 | Analytics dashboard (4 KPIs + chart) | P3-T08 | `src/web/app/admin/analytics/page.tsx` | 4 KPI cards + chart | 45m | [ ] |
| P3-T13 | Phase 3 demo (match → task → audit) | P3-T11 | `docs/demos/p3.md` | Demo script ready | 10m | [x] |

## Definition of Done

- [ ] Matching engine live, top-5
- [ ] Mentorship flow end-to-end
- [ ] Task board + templates + auto-report
- [ ] Audit log + dashboard
- [ ] Phase 3 demo script

## Risks

- Matching poor quality → filters first, similarity tie-break
- Task board unused → bot reminder + lead digest
- Audit log bloat → retention 365d, archive to Drive
- Analytics PII → aggregate only