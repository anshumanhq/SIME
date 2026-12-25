# API Specification

Base URL: `/api/v1`
Auth: Bearer JWT (Supabase Auth). Bot webhooks: HMAC signature verified.

## Memory

### POST /memory

Create memory draft.

**Body:**
```
json
{
  "club_id": "uuid",
  "type": "rule",
  "text": "Sponsor ko 6-8 hafte pehle approach karo",
  "entities": {"timeline": "6-8 weeks"},
  "source_msg_id": "wa_123",
  "confidence": 0.86
}
```

**Response:** `201` with memory object + embedding generated.

### GET /memory/search?q=&club_id=&limit=5

**Response:** `200` with `[{memory, score, citation}]`

### POST /memory/:id/approve

**Auth:** core / lead / faculty / admin
**Response:** `200` with updated memory + audit log entry

## Docs

### POST /docs/generate

**Body:**
```
json
{
  "event_id": "uuid",
  "template": "permission",
  "slots": {"date": "2027-03-15", "venue": "Computer Center", "headcount": 120}
}
```

**Response:** `201` with `{doc_id, drive_draft_url, flagged_fields: []}`

### POST /docs/:id/approve

**Auth:** lead / faculty / admin
**Response:** `200` with `{doc_id, drive_url, pdf_url}`

## Handover

### GET /clubs/:id/handover

**Response:** `200` with checklist items grouped by role + progress %

### POST /clubs/:id/handover/complete

**Body:** `{"item_id": "uuid", "user_id": "uuid"}`
**Response:** `200` with updated progress

## Match

### GET /match/:memberId

**Response:** `200` with top-5 mentors `[{user, score, reason}]`

### POST /match/request

**Body:** `{"senior_id": "uuid", "junior_id": "uuid", "note": "..."}`
**Response:** `201` with request object

## Tasks

### GET /tasks?owner=&status=

**Response:** `200` with task list

### PATCH /tasks/:id

**Body:** `{"status": "done"}`
**Response:** `200` with updated task + audit

## Onboarding

### GET /onboarding/:memberId

**Response:** `200` with checklist + progress %

### POST /onboarding/:memberId/step

**Body:** `{"step_id": "uuid"}`
**Response:** `200` with updated progress

## Admin

### GET /admin/audit?action=&user=&from=&to=

**Auth:** admin / faculty
**Response:** `200` with paginated audit log

## Error format

```
json
{
  "error": {
    "code": "GROUNDING_FAILED",
    "message": "Venue not found in DB",
    "fields": ["venue"]
  }
}
```