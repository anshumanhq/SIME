# Atomic Task Template

Har task is format mein likha jaye:

### Pn-Txx — <Task Name>

- **Description:** 1–3 lines — kya karna hai, kyun.
- **Deps:** task IDs (e.g. `P0-T02, P1-T01`) ya `—`
- **Files:** create/modify paths (relative to repo root)
- **Commands:** koi shell command chalani ho to
- **Acceptance:** testable criteria (bullet list)
- **Est:** time estimate (m = minutes, h = hours)
- **Notes:** risks, alternatives, references

## Example

### P0-T02 — Core DB schema migrations

- **Description:** 13 core tables + FKs + indexes banane hain.
- **Deps:** P0-T01
- **Files:** `infra/supabase/migrations/0001_init.sql`
- **Commands:** `supabase db push`
- **Acceptance:**
  - `\dt` mein sab 13 tables dikhe
  - Har table mein PK + created_at
  - FK constraints valid
- **Est:** 45m
- **Notes:** pgvector extension P0-T03 mein enable hoga