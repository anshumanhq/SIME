# Data Model

## ER Diagram

```
mermaid
erDiagram
    COLLEGE ||--o{ CLUB : has
    CLUB ||--o{ MEMBER : has
    CLUB ||--o{ MEMORY_ITEM : owns
    CLUB ||--o{ EVENT : hosts
    CLUB ||--o{ DOCUMENT : produces
    CLUB ||--o{ HANDOVER : requires

    USER ||--o{ MEMBER : is
    USER ||--o{ TASK : assigned
    USER ||--o{ MEMORY_ITEM : created
    USER ||--o{ DOCUMENT : approved

    EVENT ||--o{ TASK : contains
    EVENT ||--o{ DOCUMENT : generates
    EVENT ||--o{ MEMORY_ITEM : yields
    EVENT ||--o{ FEEDBACK : collects

    MEMBER ||--o{ MENTORSHIP : mentor
    MEMBER ||--o{ MENTORSHIP : mentee
    MEMBER ||--o{ ONBOARDING : completes

    DOCUMENT ||--o{ APPROVAL : has
    MEMORY_ITEM ||--o{ CITATION : cited_in

    COLLEGE { string id PK }
    CLUB { string id PK, string name, string charter_url }
    USER { string id PK, string email, string role }
    MEMBER { string id PK, string club_id FK, string user_id FK, string role, date joined }
    MEMORY_ITEM { string id PK, string club_id FK, string type, text, float confidence, string status }
    EVENT { string id PK, string club_id FK, date date, string venue, int headcount }
    DOCUMENT { string id PK, string event_id FK, string template, string status, string drive_url }
    TASK { string id PK, string event_id FK, string owner_id FK, date due, string status }
    HANDOVER { string id PK, string club_id FK, string from_user FK, string to_user FK, string checklist_json }
    MENTORSHIP { string id PK, string senior_id FK, string junior_id FK, string status }
    ONBOARDING { string id PK, string member_id FK, string role, int progress }
    APPROVAL { string id PK, string document_id FK, string approver_id FK, string status }
    FEEDBACK { string id PK, string event_id FK, int rating, text }
    CITATION { string id PK, string memory_id FK, string doc_id FK }
```

## Table Details

### clubs

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | text | STIC, TnCC, AWS SBG |
| charter_url | text | Drive link |
| created_at | timestamptz | |

### memory_items

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| club_id | uuid | FK → clubs.id |
| type | enum | rule, vendor, contact, lesson, link, date |
| text | text | canonical memory |
| entities | jsonb | extracted |
| source_msg_id | text | WA/TG message id |
| source_url | text | chat link |
| confidence | float | 0–1 |
| status | enum | draft, approved, archived |
| created_by | uuid | FK → users.id |
| approved_by | uuid | FK → users.id |
| valid_until | date | TTL for time-bound facts |
| embedding | vector(768) | pgvector |
| tags | text[] | |
| created_at | timestamptz | |

### documents

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| event_id | uuid | FK → events.id |
| template | text | permission, budget, report, approval |
| status | enum | draft, pending_approval, approved, rejected |
| content_json | jsonb | slot values |
| drive_url | text | published URL |
| created_by | uuid | |
| approved_by | uuid | |
| created_at | timestamptz | |