-- ============================================================================
-- SIME — seed.sql
-- 1 club, 5 users, 3 events, 10 memories (idempotent)
-- ============================================================================

BEGIN;

-- 1. Club (STIC @ SAREC)
INSERT INTO clubs (id, slug, name, description, is_active)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'sarec-stic',
  'SAREC Tech & Innovation Club',
  'Institutional memory and automation pilot club at SAREC, Mirzapur.',
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Auth users (dev seed only)
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('22222222-2222-4222-8222-222222222201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lead.stic@sarec.ac.in', '', NOW(), NOW(), NOW()),
  ('22222222-2222-4222-8222-222222222202', '00000000-0000-0000-8222-222222222202', 'authenticated', 'authenticated', 'faculty.stic@sarec.ac.in', '', NOW(), NOW(), NOW()),
  ('22222222-2222-4222-8222-222222222203', '00000000-0000-0000-8222-222222222203', 'authenticated', 'authenticated', 'core1.stic@sarec.ac.in', '', NOW(), NOW(), NOW()),
  ('22222222-2222-4222-8222-222222222204', '00000000-0000-0000-8222-222222222204', 'authenticated', 'authenticated', 'core2.stic@sarec.ac.in', '', NOW(), NOW(), NOW()),
  ('22222222-2222-4222-8222-222222222205', '00000000-0000-0000-8222-222222222205', 'authenticated', 'authenticated', 'junior1.stic@sarec.ac.in', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 3. Public users (5 users)
INSERT INTO users (id, email, full_name, batch_year, branch)
VALUES
  ('22222222-2222-4222-8222-222222222201', 'lead.stic@sarec.ac.in', 'Aarav Verma', 2023, 'CSE'),
  ('22222222-2222-4222-8222-222222222202', 'faculty.stic@sarec.ac.in', 'Dr. R. K. Mishra', 2000, 'CSE'),
  ('22222222-2222-4222-8222-222222222203', 'core1.stic@sarec.ac.in', 'Neha Gupta', 2024, 'ECE'),
  ('22222222-2222-4222-8222-222222222204', 'core2.stic@sarec.ac.in', 'Rohan Yadav', 2024, 'CSE'),
  ('22222222-2222-4222-8222-222222222205', 'junior1.stic@sarec.ac.in', 'Anshuman Singh', 2026, 'CSE')
ON CONFLICT (email) DO NOTHING;

-- 4. Club memberships
INSERT INTO club_members (club_id, user_id, role, title, skills, interests)
VALUES
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'lead', 'Club Coordinator', ARRAY['leadership', 'ops'], ARRAY['systems', 'hackathons']),
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'faculty', 'Faculty Advisor', ARRAY['governance', 'approvals'], ARRAY['research', 'mentorship']),
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222203', 'core', 'Design & Docs Lead', ARRAY['figma', 'docs'], ARRAY['ui', 'automation']),
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222204', 'core', 'Events Lead', ARRAY['logistics', 'budgeting'], ARRAY['workshops', 'community']),
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222205', 'member', 'Junior Developer', ARRAY['python', 'typescript', 'fastapi'], ARRAY['ai', 'backend'])
ON CONFLICT (club_id, user_id) DO NOTHING;

-- 5. Events (3 events)
INSERT INTO events (id, club_id, title, description, event_type, venue, budget_estimated, budget_actual, status, created_by)
VALUES
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 'C-PRO Coding Sprint', 'Inter-college C programming contest.', 'competition', 'Seminar Hall B', 5000, 4600, 'completed', '22222222-2222-4222-8222-222222222201'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', 'Git & Linux Bootcamp', 'Hands-on workshop for first-year students.', 'workshop', 'CS Lab 1', 2000, 1850, 'completed', '22222222-2222-4222-8222-222222222204'),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111101', 'Campus Buildathon 2027', '24-hour student software buildathon.', 'hackathon', 'Auditorium', 15000, 0, 'planned', '22222222-2222-4222-8222-222222222201')
ON CONFLICT (id) DO NOTHING;

-- 6. Memories (10 memories)
INSERT INTO memories (id, club_id, event_id, title, content, memory_type, durability, source, confidence, status, created_by, approved_by, approved_at)
VALUES
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333301', 'Permission Letter Lead Time', 'Submit auditorium/seminar hall permission letters at least 7 working days in advance with faculty sign.', 'sop', 'durable', 'seed', 1.000, 'approved', '22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222202', NOW()),
  ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333302', 'Lab Projector Backup', 'Always keep an HDMI-to-VGA adapter and backup laptop ready for CS Lab 1 workshops.', 'lesson_learned', 'durable', 'seed', 0.950, 'approved', '22222222-2222-4222-8222-222222222204', '22222222-2222-4222-8222-222222222201', NOW()),
  ('44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111101', NULL, 'Printing Bills Rule', 'Collect GST/original vendor receipts for flex banners and certificates before reimbursement.', 'budget', 'durable', 'seed', 1.000, 'approved', '22222222-2222-4222-8222-222222222204', '22222222-2222-4222-8222-222222222202', NOW()),
  ('44444444-4444-4444-8444-444444444404', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333301', 'Judge Rubric Decision', 'Use 40% implementation, 30% problem fit, 20% UX, and 10% pitch clarity for coding sprints.', 'decision', 'durable', 'seed', 0.920, 'approved', '22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222201', NOW()),
  ('44444444-4444-4444-8444-444444444405', '11111111-1111-4111-8111-111111111101', NULL, 'Handover SLA', 'Complete role handover checklists and Drive folder transfer within 14 days of new core selection.', 'sop', 'durable', 'seed', 1.000, 'approved', '22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222202', NOW()),
  ('44444444-4444-4444-8444-444444444406', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333302', 'Attendance Sheet Format', 'Export registration CSVs with roll number, branch, year, and signature column for event reports.', 'template', 'durable', 'seed', 0.900, 'approved', '22222222-2222-4222-8222-222222222203', '22222222-2222-4222-8222-222222222201', NOW()),
  ('44444444-4444-4444-8444-444444444407', '11111111-1111-4111-8111-111111111101', NULL, 'Sponsor Outreach Deck', 'Keep a 1-page sponsorship tier sheet updated before every semester flagship event.', 'faq', 'durable', 'seed', 0.880, 'approved', '22222222-2222-4222-8222-222222222203', '22222222-2222-4222-8222-222222222201', NOW()),
  ('44444444-4444-4444-8444-444444444408', '11111111-1111-4111-8111-111111111101', '33333333-3333-4333-8333-333333333303', 'Wi-Fi Desk Check', 'Verify guest MAC allowlisting with IT cell 48 hours before any hackathon.', 'sop', 'durable', 'seed', 0.940, 'approved', '22222222-2222-4222-8222-222222222204', '22222222-2222-4222-8222-222222222201', NOW()),
  ('44444444-4444-4444-8444-444444444409', '11111111-1111-4111-8111-111111111101', NULL, 'Draft Poster Note', 'Check college crest resolution before finalizing Instagram announcement posts.', 'general', 'ephemeral', 'seed', 0.650, 'draft', '22222222-2222-4222-8222-222222222205', NULL, NULL),
  ('44444444-4444-4444-8444-444444444410', '11111111-1111-4111-8111-111111111101', NULL, 'Office Desk Contact', 'Coordinate with administrative office desk for stamped dispatch numbers on approval notes.', 'contact', 'durable', 'seed', 0.910, 'approved', '22222222-2222-4222-8222-222222222202', '22222222-2222-4222-8222-222222222202', NOW())
ON CONFLICT (id) DO NOTHING;

COMMIT;