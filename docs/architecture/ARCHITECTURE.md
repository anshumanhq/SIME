# SIME Architecture

## Design Principles

| Principle | Matlab | Impact |
|---|---|---|
| Low-code first | Heavy coding team nahi | Notion/AppSheet + Gemini |
| Chat-native capture | Seniors WhatsApp pe hi | Bot/export ingestion |
| Memory is club-scoped | Seniors graduate ho jayenge | club_id bind, user_id nahi |
| Human-in-the-loop | AI galat doc na banaye | draft → approve → publish |
| Local-first where possible | Privacy + free tier | Drive/Sheets primary |
| Handover by design | Har semester transfer | owner + checklist mandatory |

## High-Level Architecture

```
mermaid
flowchart TB
    subgraph USERS["Users"]
        S["Seniors / Core"]
        J["Juniors"]
        F["Faculty"]
        A["Admin"]
    end

    subgraph CHANNELS["Input"]
        WA["WhatsApp"]
        TG["Telegram"]
        EM["Email / Form"]
        WEB["Web Portal"]
    end

    subgraph SIME["SIME Core"]
        ING["Ingestion"]
        CLS["Classifier"]
        MEM["Memory Store"]
        DOC["Doc Engine"]
        MATCH["Matching"]
        TASK["Task Tracker"]
        ONB["Onboarding"]
    end

    subgraph DATA["Data"]
        DB[("Supabase Postgres")]
        VEC[("pgvector")]
        DRIVE[("Google Drive")]
        CACHE[("Upstash Redis")]
    end

    subgraph AI["AI"]
        LLM["Gemini Flash"]
        EMB["Embedding"]
        GRD["Grounding"]
    end

    subgraph OUT["Output"]
        BOTR["Bot Replies"]
        GEN["Docs PDF/DOCX"]
        DASH["Dashboard"]
        NOTIF["Notifications"]
    end

    S --> WA & TG & WEB
    J --> WA & WEB
    WA & TG & EM --> ING
    WEB --> ING
    ING --> CLS --> MEM
    MEM --> DB & VEC
    MEM --> EMB
    MEM --> MATCH
    MEM --> ONB
    DOC --> GRD --> LLM
    GRD --> GEN
    TASK --> DB
    ONB --> DB
    MEM --> BOTR
    GEN --> DRIVE
    DB --> DASH
    BOTR --> WA & TG
    NOTIF --> WA & EM
```

## Module Sitemap

```
mermaid
flowchart LR
    ROOT["sime/"] --> M1["src/"]
    M1 --> C1["bot/"]
    M1 --> C2["doc-engine/"]
    M1 --> C3["web/"]
    M1 --> C4["shared/"]

    C1 --> C1a["adapters/"]
    C1 --> C1b["handlers/"]
    C1 --> C1c["middleware/"]

    C2 --> C2a["templates/"]
    C2 --> C2b["render.ts"]
    C2 --> C2c["grounding.ts"]
    C2 --> C2d["auto-report.ts"]

    C3 --> C3a["app/api/"]
    C3 --> C3b["app/knowledge/"]
    C3 --> C3c["app/clubs/"]
    C3 --> C3d["app/docs/"]
    C3 --> C3e["app/tasks/"]
    C3 --> C3f["app/people/"]
    C3 --> C3g["app/onboarding/"]
    C3 --> C3h["app/admin/"]

    C4 --> C4a["db/"]
    C4 --> C4b["ai/"]
    C4 --> C4c["auth/"]
    C4 --> C4d["drive/"]
    C4 --> C4e["match/"]
```

## Portal Sitemap

```
mermaid
flowchart TD
    HOME["/"] --> CLUBS["/clubs"]
    HOME --> EVENTS["/events"]
    HOME --> KNOW["/knowledge"]
    HOME --> DOCS["/docs"]
    HOME --> PEOPLE["/people"]
    HOME --> TASKS["/tasks"]
    HOME --> ONB["/onboarding"]
    HOME --> ADMIN["/admin"]

    CLUBS --> C1["/clubs/:id"]
    C1 --> C1a["Overview"]
    C1 --> C1b["Members"]
    C1 --> C1c["Events"]
    C1 --> C1d["SOP"]
    C1 --> C1e["Handover"]

    KNOW --> K1["/knowledge/search"]
    KNOW --> K2["/knowledge/:id"]

    DOCS --> D1["/docs/generate"]
    DOCS --> D2["/docs/:id/approve"]

    PEOPLE --> P1["/people/mentors"]

    TASKS --> T1["/tasks/board"]

    ONB --> O1["/onboarding/:clubId"]

    ADMIN --> AD1["/admin/audit"]
    ADMIN --> AD2["/admin/analytics"]
    ADMIN --> AD3["/admin/users"]
```

## Deployment Topology

```
mermaid
flowchart TB
    subgraph DEV["Dev"]
        D1["Docker Compose"]
        D2["ngrok"]
    end

    subgraph PROD["Production"]
        P1["Vercel — Next.js"]
        P2["Render — Bot worker"]
        P3["Supabase — Postgres + pgvector + Auth"]
        P4["Google Drive"]
        P5["Upstash Redis"]
    end

    subgraph EXT["External"]
        E1["Gemini API"]
        E2["Telegram API"]
        E3["WhatsApp Cloud API"]
        E4["Drive API"]
    end

    DEV --> PROD
    P1 --> P3 & E1
    P2 --> P3 & P5 & E1 & E2 & E3
    P1 --> E4
```