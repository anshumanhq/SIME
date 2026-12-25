-- ============================================================================
-- SIME — 0004_handover_templates.sql
-- Default role-based handover/onboarding templates (member, core, lead)
-- ============================================================================

INSERT INTO handover_templates (id, club_id, role, title, items)
VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    NULL,
    'member',
    'New Member Onboarding (14-Day SLA)',
    '[
      {"id": "m1", "label": "Join club Telegram/WhatsApp group and read pinned rules"},
      {"id": "m2", "label": "Sign in to SIME web portal with college Google account"},
      {"id": "m3", "label": "Read top 5 approved SOPs in Knowledge Search"},
      {"id": "m4", "label": "Submit 1 draft memory item or event note"},
      {"id": "m5", "label": "Request a senior mentor via /people/mentors"}
    ]'::jsonb
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    NULL,
    'core',
    'Core Team Handover Checklist',
    '[
      {"id": "c1", "label": "Get access to shared Google Drive club folder"},
      {"id": "c2", "label": "Review permission letter & budget sheet templates"},
      {"id": "c3", "label": "Approve or triage pending draft memories in review queue"},
      {"id": "c4", "label": "Verify upcoming event tasks and owner deadlines"},
      {"id": "c5", "label": "Record key vendor/office contacts in SIME memory"},
      {"id": "c6", "label": "Complete shadow run of one event end-to-end"}
    ]'::jsonb
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    NULL,
    'lead',
    'Club Lead Handover Checklist',
    '[
      {"id": "l1", "label": "Transfer Google Drive folder ownership"},
      {"id": "l2", "label": "Transfer Supabase, Vercel, and Render project access"},
      {"id": "l3", "label": "Rotate GEMINI_API_KEY, TELEGRAM_BOT_TOKEN, and AUTH_SECRET"},
      {"id": "l4", "label": "Transfer Telegram bot & WhatsApp business ownership"},
      {"id": "l5", "label": "Brief Faculty Advisor and confirm new lead role in DB"},
      {"id": "l6", "label": "Conduct 30-min recorded handover training session"}
    ]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;