-- ============================================================================
-- SIME — 0005_task_templates.sql
-- Event task templates table + 3 seeded templates (hackathon, workshop, fest)
-- ============================================================================

CREATE TABLE IF NOT EXISTS task_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL UNIQUE CHECK (event_type IN ('hackathon', 'workshop', 'fest')),
  title TEXT NOT NULL,
  description TEXT,
  tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS (read by authenticated users, write by service_role/admin)
ALTER TABLE task_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS task_templates_read_all ON task_templates;
CREATE POLICY task_templates_read_all ON task_templates
  FOR SELECT USING (auth.role() = 'authenticated');

-- Seed 3 default event task templates
INSERT INTO task_templates (event_type, title, description, tasks)
VALUES
  (
    'hackathon',
    'Hackathon Execution Template',
    'End-to-end checklist for a 24-hour student buildathon.',
    '[
      {"title": "Submit auditorium permission letter", "owner_role": "lead", "due_offset_days": -14, "priority": "high"},
      {"title": "Finalize budget sheet and sponsor one-pager", "owner_role": "core", "due_offset_days": -10, "priority": "high"},
      {"title": "Send guest Wi-Fi MAC list to IT cell", "owner_role": "core", "due_offset_days": -2, "priority": "medium"},
      {"title": "Publish problem statements and judging rubric", "owner_role": "lead", "due_offset_days": -1, "priority": "high"},
      {"title": "Collect GST bills and upload event photos to Drive", "owner_role": "core", "due_offset_days": 1, "priority": "medium"},
      {"title": "Generate and approve post-event report", "owner_role": "lead", "due_offset_days": 3, "priority": "medium"}
    ]'::jsonb
  ),
  (
    'workshop',
    'Workshop / Bootcamp Template',
    'Standard checklist for hands-on lab workshops.',
    '[
      {"title": "Book CS Lab and submit permission letter", "owner_role": "lead", "due_offset_days": -7, "priority": "high"},
      {"title": "Test projector, HDMI-to-VGA adapter, and backup laptop", "owner_role": "core", "due_offset_days": -1, "priority": "high"},
      {"title": "Prepare registration & attendance CSV sheet", "owner_role": "member", "due_offset_days": -1, "priority": "medium"},
      {"title": "Verify participant names for e-certificates", "owner_role": "core", "due_offset_days": 1, "priority": "medium"},
      {"title": "Save lessons learned to SIME memory", "owner_role": "core", "due_offset_days": 2, "priority": "low"}
    ]'::jsonb
  ),
  (
    'fest',
    'Annual Tech / Cultural Fest Template',
    'Multi-track event checklist with vendor and dispatch tracking.',
    '[
      {"title": "Submit principal approval note and master budget", "owner_role": "lead", "due_offset_days": -21, "priority": "high"},
      {"title": "Record dispatch register reference number", "owner_role": "lead", "due_offset_days": -14, "priority": "high"},
      {"title": "Confirm vendor quotes for banners, audio, and stage", "owner_role": "core", "due_offset_days": -10, "priority": "high"},
      {"title": "Run audio/mic check and volunteer shift briefing", "owner_role": "core", "due_offset_days": -1, "priority": "high"},
      {"title": "Return hall keys and collect caretaker sign-off", "owner_role": "member", "due_offset_days": 0, "priority": "high"},
      {"title": "Reconcile vendor GST receipts for reimbursement", "owner_role": "core", "due_offset_days": 3, "priority": "high"}
    ]'::jsonb
  )
ON CONFLICT (event_type) DO NOTHING;