# Phase 2 — Automation

**Duration:** 4 hafte
**Objective:** Doc engine (permission letter, budget sheet, event report, approval note) + chat bot (Telegram/WhatsApp) live. Seniors ka clerical kaam 80% kam.

## Prerequisites

- Phase 1 complete
- Telegram bot token ya WhatsApp Cloud API access
- Google service account (Drive API)

## Tasks

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| P2-T01 | Template engine — DOCX slot-fill | P0-T06 | `src/doc-engine/render.ts` | `render("permission", {...})` → DOCX | 45m | [x] |
| P2-T02 | 4 templates: permission, budget, report, approval | P2-T01 | `src/doc-engine/templates/*.docx` | Har template slots documented | 1h | [x] |
| P2-T03 | `POST /api/v1/docs/generate` | P2-T01 | `src/web/app/api/docs/generate/route.ts` | Brief → DOCX draft | 45m | [x] |
| P2-T04 | Grounding validator (dates, venue, amounts, signatory) | P2-T03 | `src/doc-engine/grounding.ts` | Invalid date → 422 + flag | 1h | [x] |
| P2-T05 | `POST /api/v1/docs/:id/approve` + PDF export | P2-T03 | `src/web/app/api/docs/[id]/approve/route.ts` | Draft → approved → PDF → Drive | 30m | [x] |
| P2-T06 | Drive integration — upload + save URL | P2-T05 | `src/shared/drive/upload.ts` | Approved doc Drive mein + DB `drive_url` | 30m | [x] |
| P2-T07 | Bot worker skeleton — Telegraf webhook | P0-T06 | `src/bot/index.ts`, `src/bot/adapters/telegram.ts` | `/start` → reply, webhook verify | 45m | [x] |
| P2-T08 | WhatsApp Cloud API adapter | P2-T07 | `src/bot/adapters/whatsapp.ts` | Test msg → webhook → reply | 1h | [x] |
| P2-T09 | Bot: `/save <text>` — memory draft | P2-T07, P1-T01 | `src/bot/handlers/save.ts` | Msg → draft + confirmation | 30m | [x] |
| P2-T10 | Bot: `/ask <q>` — RAG + citation | P1-T02, P2-T07 | `src/bot/handlers/ask.ts` | Answer + 1–3 citations + fallback | 1h | [x] |
| P2-T11 | Bot: rate limit (Upstash, 20/min) | P2-T07 | `src/bot/middleware/ratelimit.ts` | 21st → 429 | 20m | [x] |
| P2-T12 | Bot: `/review` — low-confidence queue | P2-T09 | `src/bot/handlers/review.ts` | Draft list → approve | 30m | [x] |
| P2-T13 | Web `/docs/generate` page | P2-T03 | `src/web/app/docs/generate/page.tsx` | Form → generate → download | 45m | [x] |
| P2-T14 | Web `/docs/:id/approve` | P2-T05 | `src/web/app/docs/[id]/approve/page.tsx` | Approve → PDF + Drive link | 30m | [x] |
| P2-T15 | Grounding unit tests (10 cases) | P2-T04 | `tests/unit/grounding.test.ts` | 10/10 pass | 30m | [x] |
| P2-T16 | SOPs update (doc-generation, memory-ingestion) | P2-T05 | `docs/sops/*.md` | SOPs refreshed | 30m | [x] |
| P2-T17 | Phase 2 demo (`/ask` + brief → permission → approve) | P2-T13 | `docs/demos/p2.md` | Demo script ready | 10m | [x] |

## Definition of Done

- [ ] 4 templates render + grounding passes
- [ ] Generate → approve → Drive flow live
- [ ] Telegram bot: `/save`, `/ask`, `/review` working
- [ ] WhatsApp adapter live (test group)
- [ ] Rate limit + audit log
- [ ] Grounding tests 10/10
- [ ] SOPs updated
- [ ] Phase 2 demo script

## Risks

- WA API approval delay → Telegram-first, test number fallback
- DOCX break on edge case → schema validation + plain-text fallback
- LLM hallucinate date/amount → grounding strict=true, block
- Bot spam → rate limit + admin-only commands