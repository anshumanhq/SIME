# SOP — Document Generation

**Owner:** Core team
**Frequency:** Every event (permission letter, budget, report)

## Generate permission letter

1. **Create event** (if not exists)
   - `/events/new` → name, date, venue, headcount
   - Venue must exist in `venues` table

2. **Open `/docs/generate`**
   - Select template: `permission`
   - Fill slots:
     - event_name
     - date (future, within semester)
     - venue (from dropdown)
     - headcount
     - faculty_name (dropdown of current faculty)
   - Submit

3. **Review draft**
   - System returns DOCX draft + `flagged_fields`
   - If any field flagged → fix slot → regenerate

4. **Approve**
   - Lead → `/docs/:id/approve`
   - Faculty approves via email link or portal
   - On approval → PDF generated → uploaded to Drive → `drive_url` saved

5. **Share**
   - Download PDF or share Drive link to faculty/admin

## Grounding rules (auto-check)

| Field | Rule |
|---|---|
| date | must be future, within semester end |
| venue | must exist in `venues` table |
| headcount | 10 ≤ N ≤ 500 |
| budget_total | must equal sum of budget rows |
| signatory | must be current office-bearer |

Violation → field highlighted, **not auto-fixed**.

## Budget sheet

1. `/docs/generate` → template `budget`
2. Add line items: `[{item, qty, unit_cost}]`
3. System computes total, validates against approval limit
4. Treasurer + Faculty approve
5. Approved → PDF → Drive

## Event report

1. After event → `/events/:id/report`
2. Auto-fills: attendance, tasks completed, feedback summary
3. Add photos (Drive links), outcomes
4. Lead approves → PDF → Drive
5. Report metadata added to memory (lesson items)