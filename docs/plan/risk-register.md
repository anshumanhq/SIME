# Risk Register

Format: `Risk | Likelihood | Impact | Mitigation | Owner | Trigger`

| # | Risk | L | I | Mitigation | Owner | Trigger |
|---|---|---|---|---|---|---|
| R1 | Supabase 500MB full | M | H | TTL on ephemeral items; monthly cleanup cron; embeddings compressed | Admin | >80% usage |
| R2 | Gemini rate limit (15 RPM) | H | M | Cache embeddings; retry with backoff; batch requests | Dev | 429 received |
| R3 | WhatsApp API approval delay | H | M | Telegram-first; WA Cloud API test number fallback | Bot owner | >7d pending |
| R4 | LLM hallucination in generated docs | M | H | Grounding validator strict=true; human approval mandatory | Doc-engine dev | Any flagged field |
| R5 | RLS misconfig → data leak | L | H | CI runs RLS test queries; deny-by-default; audit log | Admin | Any 200 on cross-club query |
| R6 | Bot spam in group | M | L | Rate limit 20/min; admin-only commands; allowlist | Bot dev | 429 triggered |
| R7 | Faculty not approving docs | M | M | Escalation matrix; SLA 48h; reminder bot | Core lead | >48h pending |
| R8 | Next batch not trained | M | H | P4 mandatory; session recording; FIRST-30-DAYS.md | Core lead | Phase 4 exit |
| R9 | Credentials lost on handover | M | H | 2FA handover checklist; CREDENTIAL-TRANSFER.md; sealed doc | Core lead | Phase 4 exit |
| R10 | Free tier exhaustion | M | M | Monthly cost review; usage alerts; upgrade path doc | Admin | Any service >80% |
| R11 | PII leaked in memory items | M | H | PII redaction step in ingestion SOP; no phone numbers | Reviewer | Manual audit |
| R12 | Vector search slow (>2s) | L | M | HNSW index; top-k=5; cache popular queries | Dev | p95 > 2s |
| R13 | Data loss (Supabase free tier pause) | L | H | Weekly `pg_dump` to Drive; 7-day retention | Admin | 7d inactive |
| R14 | Bot token leaked in repo | L | H | `.gitignore`; secret scanning in CI; rotate immediately | Admin | Any commit hit |

## Escalation matrix

- **R1, R13** → Admin → Core lead → Faculty
- **R4, R11** → Doc-engine dev → Core lead → Faculty
- **R3, R7** → Core lead → Faculty → HOD