# SIME — SAREC Institutional Memory Engine

SIME is a college club institutional memory platform for **Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur**. It preserves club knowledge, reduces senior clerical work, and gives juniors self-service access with citations.

## Core Capabilities

- **Memory Ingestion & Search:** Store durable club memories (SOPs, budgets, contacts, decisions) with 768-d vector embeddings (`pgvector` + Gemini `text-embedding-004`).
- **Auto-Document Engine:** Generate DOCX drafts (permission letters, budget sheets, event reports, approval notes) with grounding validation and PDF/Drive export.
- **Chat-to-Memory Bot:** Telegram (Telegraf) and WhatsApp Cloud API adapters for `/save`, `/ask`, and `/review`.
- **Handover & Onboarding Portal:** Role-based checklists (Member, Core, Lead) with progress tracking and audit logging.
- **Mentorship & Task Tracker:** Cosine-similarity senior-junior matching and event kanban boards.

## Tech Stack

- **Web:** Next.js 14 (App Router), TypeScript (strict), Tailwind CSS
- **Database & Auth:** Supabase Postgres 15 + pgvector (HNSW) + RLS + Google OAuth
- **AI / Embeddings:** Google Gemini 1.5 Flash & `text-embedding-004`
- **Cache / Rate Limit:** Upstash Redis
- **Docs & Storage:** `docxtemplater`, `pdf-lib`, Google Drive API
- **Bot:** Telegraf + WhatsApp Cloud API
- **Deploy:** Vercel (web) + Render (bot) + GitHub Actions (CI)

## Quick Start (5 Minutes)

```bash
# 1. Clone and install
git clone https://github.com/anshumanhq/SIME.git
cd SIME
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY, GEMINI_API_KEY

# 3. Bootstrap local DB (optional Docker) or push to Supabase
docker compose -f infra/docker-compose.yml up -d
./scripts/bootstrap-db.sh
./scripts/seed-dev.sh

# 4. Run dev server
npm run dev
```

## Project Structure

```text
SIME/
├── docs/
│   ├── architecture/   # ARCHITECTURE.md, DATA_MODEL.md, API_SPEC.md, RBAC.md
│   ├── diagrams/       # System & ER SVGs
│   ├── plan/           # Phase 0 to Phase 4 execution plans
│   └── sops/           # Ingestion, doc-gen, handover SOPs
├── infra/
│   ├── docker-compose.yml
│   ├── vercel.json
│   └── supabase/       # migrations/ & seed.sql
├── scripts/            # bootstrap-db.sh, seed-dev.sh, export-wa-chat.py
└── src/                # web/, bot/, doc-engine/, shared/
```

## Execution Plan

See `docs/plan/README.md` for phase-wise execution (`P0` Foundation → `P4` Legacy).

## License

MIT — see `LICENSE`.