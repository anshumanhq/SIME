# SIME — Execution Plan

**SIME (SAREC Institutional Memory Engine)** — ek system jo college clubs ki
institutional memory ko preserve karta hai, seniors ka manual kaam kam karta hai,
aur juniors ko self-service deta hai.

## Kaise use karein (AI Agent ke liye)

1. Ek waqt mein **ek task ID** lo (e.g. `P0-T03`).
2. `Deps` column check karo — sab deps `[x]` hone chahiye.
3. Files banao / modify karo.
4. Acceptance criteria **test** karo.
5. Pass ho to task table mein `[ ]` → `[x]` mark karo.
6. Ambiguous task ho to **ruk jao aur user se puchho** — assume mat karo.
7. Secrets kabhi commit na karo; sirf `.env.example` update karo.

## Phase Overview

| Phase | Naam | Duration | Objective | Exit Criterion |
|---|---|---|---|---|
| P0 | Foundation | 2 hafte | Infra, DB schema, pilot data | Supabase live + 20–30 memory items |
| P1 | MVP Core | 3 hafte | Memory ingest + search + handover | Junior bot se sawaal poochh sake |
| P2 | Automation | 4 hafte | Doc engine + chat bot | Brief se approved permission letter |
| P3 | Scale | 3 hafte | Matching + tasks + audit | Senior-junior match live |
| P4 | Legacy | 2 hafte | Handbook + SOP + training | Next batch trained |

## Task ID Format

`Pn-Txx` — Phase `n`, Task `xx`
- `B-xx` — Bootstrap tasks (Phase 0 ke andar)
- `P0-Txx` to `P4-Txx` — Phase tasks

## Progress Tracking

Har phase file mein task table ke aage `[ ]` / `[x]` checkbox hai. Agent update kare:

- `[ ] P0-T01 — Supabase project create` → `[x] P0-T01 — Supabase project create`

## Phase Files

- [phase-0-foundation.md](phase-0-foundation.md)
- [phase-1-mvp.md](phase-1-mvp.md)
- [phase-2-automation.md](phase-2-automation.md)
- [phase-3-scale.md](phase-3-scale.md)
- [phase-4-legacy.md](phase-4-legacy.md)

## Cross-cutting Docs

- [task-template.md](task-template.md)
- [tech-stack.md](tech-stack.md)
- [env-vars.md](env-vars.md)
- [risk-register.md](risk-register.md)

## Architecture Docs

- `../architecture/ARCHITECTURE.md`
- `../architecture/DATA_MODEL.md`
- `../architecture/API_SPEC.md`
- `../architecture/RBAC.md`

## SOPs

- `../sops/memory-ingestion.md`
- `../sops/doc-generation.md`
- `../sops/handover.md`