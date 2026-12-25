# Phase 4 — Legacy

**Duration:** 2 hafte
**Objective:** Handbook + SOPs + next-batch training. Aap graduate ho jao, system chalta rahe.

## Prerequisites

- Phase 3 complete
- Next batch identified

## Tasks

| ID | Task | Deps | Files | Acceptance | Est | Done |
|---|---|---|---|---|---|---|
| P4-T01 | `HANDOVER-HANDBOOK.md` — full system handbook | All phases | `docs/plan/HANDOVER-HANDBOOK.md` | 20+ pages, architecture + SOPs + contacts | 2h | [x] |
| P4-T02 | `CREDENTIAL-TRANSFER.md` | P4-T01 | `docs/plan/CREDENTIAL-TRANSFER.md` | 2FA handover steps + owner table | 30m | [x] |
| P4-T03 | SOP refresh (memory, doc-gen, handover, onboarding, matching) | P4-T01 | `docs/sops/*.md` | Har SOP mein who/when/how/rollback | 1h | [x] |
| P4-T04 | `scripts/export-wa-chat.py` — WA export → memory JSON | P4-T01 | `scripts/export-wa-chat.py` | 1 club export → 20 items JSON | 30m | [x] |
| P4-T05 | Next-batch training deck (15 slides) | P4-T01 | `docs/training/deck.md` | 15 slides: why, what, how, who | 1h | [x] |
| P4-T06 | Training session (live) + recording | P4-T05 | `docs/training/session.md` | 30-min recording + Q&A noted | 1h | [ ] |
| P4-T07 | `FIRST-30-DAYS.md` — onboarding for new core | P4-T05 | `docs/training/FIRST-30-DAYS.md` | Day 1/7/14/30 milestones | 30m | [x] |
| P4-T08 | Phase 4 demo + final showcase (5 min) | P4-T06 | `docs/demos/final.md` | Video uploaded, linked in README | 15m | [ ] |

## Definition of Done

- [ ] Handbook published (20+ pages)
- [ ] Credential transfer doc + 2FA handover done
- [ ] All SOPs refreshed
- [ ] Next batch trained (session recording)
- [ ] Final showcase video
- [ ] README updated with links

## Exit checklist (batch handover)

- [ ] Drive folder ownership transferred
- [ ] Supabase project access transferred
- [ ] Vercel project transferred
- [ ] Gemini API key rotated + new owner
- [ ] Telegram bot owner transferred
- [ ] WhatsApp business account transferred
- [ ] Google service account transferred
- [ ] Next core team has run one event using SIME end-to-end