# SOP — Memory Ingestion

**Owner:** Core team
**Frequency:** Weekly (pilot: manual), daily (post Phase 2: bot auto)

## Manual flow (Phase 0–1)

1. **Export WhatsApp chat**
   - Group → More → Export chat → Without media
   - Save `chat.txt` to `docs/pilot/raw/`

2. **Run extraction script**
   ```
   python scripts/export-wa-chat.py docs/pilot/raw/chat.txt > docs/pilot/candidates.json
   ```

3. **Filter durable items**
   - Durable: rules, vendor quotes, deadlines, contacts, lessons
   - Ephemeral: greetings, "ok", "done", logistics only

4. **Schema check**
   - Har item mein: `type`, `text`, `entities`, `confidence`
   - Confidence > 0.7 → auto-approve
   - 0.4–0.7 → human review queue
   - < 0.4 → drop

5. **PII redaction**
   - Phone numbers, personal emails → replace with `[REDACTED]`
   - Names allowed only for public roles (faculty, vendors)

6. **Insert**
   ```
   npm run seed:memory docs/pilot/memory-items.json
   ```

7. **Approve**
   - Core team reviews `/knowledge/search`
   - Approves via `/knowledge/:id`

## Automated flow (Phase 2+)

1. Bot receives `/save <text>` or auto-classifies group messages
2. Classifier → extractor → confidence score
3. Auto-save if conf ≥ 0.7; else `/review` queue
4. Core team weekly clears queue

## Quality checks

- Weekly: sample 10 approved items, verify accuracy
- Monthly: prune expired items (valid_until < today)
- Never store: passwords, phone numbers, bank details, personal IDs