-- ============================================================================
-- SIME — 0003_rls.sql
-- Row Level Security (Deny by Default, Club-Scoped Read, Role-Based Write)
-- ============================================================================

-- Helper functions
CREATE OR REPLACE FUNCTION is_club_member(target_club_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM club_members
    WHERE club_id = target_club_id
      AND user_id = auth.uid()
      AND left_at IS NULL
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION has_club_role(target_club_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM club_members
    WHERE club_id = target_club_id
      AND user_id = auth.uid()
      AND left_at IS NULL
      AND role = ANY(allowed_roles)
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS on all 13 tables
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. clubs
CREATE POLICY clubs_read_member ON clubs FOR SELECT USING (is_club_member(id));
CREATE POLICY clubs_write_admin ON clubs FOR ALL USING (has_club_role(id, ARRAY['super_admin', 'lead']));

-- 2. users
CREATE POLICY users_read_self ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY users_update_self ON users FOR UPDATE USING (id = auth.uid());

-- 3. club_members
CREATE POLICY club_members_read ON club_members FOR SELECT USING (is_club_member(club_id));
CREATE POLICY club_members_write ON club_members FOR ALL USING (has_club_role(club_id, ARRAY['super_admin', 'lead', 'faculty']));

-- 4. events
CREATE POLICY events_read ON events FOR SELECT USING (is_club_member(club_id));
CREATE POLICY events_write ON events FOR ALL USING (has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead', 'core']));

-- 5. memories
CREATE POLICY memories_read ON memories FOR SELECT USING (is_club_member(club_id));
CREATE POLICY memories_insert ON memories FOR INSERT WITH CHECK (is_club_member(club_id));
CREATE POLICY memories_update ON memories FOR UPDATE USING (has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead', 'core']));
CREATE POLICY memories_delete ON memories FOR DELETE USING (has_club_role(club_id, ARRAY['super_admin', 'lead']));

-- 6. memory_citations
CREATE POLICY citations_read ON memory_citations FOR SELECT
  USING (EXISTS (SELECT 1 FROM memories m WHERE m.id = memory_id AND is_club_member(m.club_id)));
CREATE POLICY citations_write ON memory_citations FOR ALL
  USING (EXISTS (SELECT 1 FROM memories m WHERE m.id = memory_id AND has_club_role(m.club_id, ARRAY['super_admin', 'faculty', 'lead', 'core'])));

-- 7. documents
CREATE POLICY documents_read ON documents FOR SELECT USING (is_club_member(club_id));
CREATE POLICY documents_insert ON documents FOR INSERT WITH CHECK (has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead', 'core']));
CREATE POLICY documents_update ON documents FOR UPDATE USING (has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead']));

-- 8. handover_templates
CREATE POLICY handover_templates_read ON handover_templates FOR SELECT USING (club_id IS NULL OR is_club_member(club_id));
CREATE POLICY handover_templates_write ON handover_templates FOR ALL USING (club_id IS NOT NULL AND has_club_role(club_id, ARRAY['super_admin', 'lead']));

-- 9. handover_progress
CREATE POLICY handover_progress_read ON handover_progress FOR SELECT USING (is_club_member(club_id));
CREATE POLICY handover_progress_write_self ON handover_progress FOR ALL USING (user_id = auth.uid() OR has_club_role(club_id, ARRAY['super_admin', 'lead']));

-- 10. tasks
CREATE POLICY tasks_read ON tasks FOR SELECT USING (is_club_member(club_id));
CREATE POLICY tasks_write ON tasks FOR ALL USING (has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead', 'core']));

-- 11. mentorship_matches
CREATE POLICY matches_read ON mentorship_matches FOR SELECT USING (is_club_member(club_id));
CREATE POLICY matches_write ON mentorship_matches FOR ALL USING (mentor_id = auth.uid() OR mentee_id = auth.uid() OR has_club_role(club_id, ARRAY['super_admin', 'lead']));

-- 12. bot_interactions (service_role bypasses RLS; admins can inspect)
CREATE POLICY bot_interactions_read ON bot_interactions FOR SELECT USING (club_id IS NOT NULL AND has_club_role(club_id, ARRAY['super_admin', 'lead']));

-- 13. audit_logs (read-only for lead/faculty/admin; insert via service_role/triggers)
CREATE POLICY audit_logs_read ON audit_logs FOR SELECT USING (club_id IS NOT NULL AND has_club_role(club_id, ARRAY['super_admin', 'faculty', 'lead']));