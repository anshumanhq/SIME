# SOP — Handover

**Owner:** Club lead → incoming lead
**Frequency:** Semester end + graduation

## Handover tiers

### Tier 1 — Member onboarding (every new member)

Checklist:
- [ ] Read club charter + SOP
- [ ] Join WhatsApp/Telegram + Drive
- [ ] Pick 1 micro-task (45 min, no commitment)

SLA: 14 days. Bot sends reminder at day 7.

### Tier 2 — Core team onboarding

Checklist:
- [ ] All Tier 1
- [ ] Access transfer: Drive, bot admin, socials
- [ ] Meet 3 seniors + faculty coordinator
- [ ] Review last 2 event reports

SLA: 14 days.

### Tier 3 — Lead handover (semester end)

Checklist:
- [ ] All Tier 2
- [ ] Budget history + vendor list reviewed
- [ ] Sponsor contacts transferred
- [ ] Alumni contacts transferred
- [ ] Passwords + 2FA handover (see `CREDENTIAL-TRANSFER.md`)
- [ ] Sign handover doc (digital signature)
- [ ] Run one event end-to-end using SIME

SLA: 21 days.

## Credential transfer checklist

For each service, record:
- Service name
- Current owner (name + email)
- New owner (name + email)
- 2FA method (TOTP / SMS / backup codes)
- Date transferred
- Verification (new owner login tested)

Services:
- Supabase project
- Vercel project
- Gemini API key
- Telegram bot (BotFather owner)
- WhatsApp Cloud API account
- Google Drive folder (ownership)
- Google service account (Drive API)
- Upstash Redis
- Domain (if any)

## Handover document (sign-off)

```
markdown
# Handover — <Club Name> — <Semester>

- From: <name, role> — <date>
- To: <name, role> — <date>

## Artifacts transferred

- [ ] Drive folder (link + permissions)
- [ ] Bot admin (Telegram @bot, WA number)
- [ ] Social media (Instagram, LinkedIn, Twitter)
- [ ] Budget sheet + receipts
- [ ] Vendor list + contact
- [ ] Sponsor contacts
- [ ] Alumni contacts
- [ ] Pending tasks (see `/tasks/board`)
- [ ] Upcoming events (see `/events`)
- [ ] SOP docs (latest version)

## Sign-off

- [ ] From (lead): signature + date
- [ ] To (incoming lead): signature + date
- [ ] Faculty coordinator: signature + date
```

## Verification

After handover, incoming lead must:
1. Login to every service (checklist tick)
2. Run one memory ingestion
3. Generate one doc
4. Complete one onboarding
5. Report back to faculty

If any step fails → handover incomplete → repeat.