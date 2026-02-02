-- =====================================================
-- ONLINE LEARNING MOTIVATION - ROW LEVEL SECURITY POLICIES
-- Implements role-based access control
-- =====================================================

-- Helper function to get user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
BEGIN
    RETURN (SELECT role FROM profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to check if user is teacher of target student
CREATE OR REPLACE FUNCTION is_teacher_of(student_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM assignments 
        WHERE teacher_id = auth.uid() 
        AND student_id = student_uuid
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to check if user is management
CREATE OR REPLACE FUNCTION is_management()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN get_user_role() = 'management';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- PROFILES POLICIES
-- =====================================================

-- Students can view their own profile
CREATE POLICY "Students can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Teachers can view assigned students' profiles
CREATE POLICY "Teachers can view assigned students"
ON profiles FOR SELECT
TO authenticated
USING (
    is_teacher_of(id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all profiles in their institution
CREATE POLICY "Management can view all profiles"
ON profiles FOR SELECT
TO authenticated
USING (is_management());

-- Users can update their own profile (limited fields)
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (
    id = auth.uid()
    -- Cannot change role or institution
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
    AND institution_id = (SELECT institution_id FROM profiles WHERE id = auth.uid())
);

-- =====================================================
-- ACTIVITY_LOGS POLICIES
-- =====================================================

-- Students can insert their own activity
CREATE POLICY "Students can insert own activity"
ON activity_logs FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Students can view their own activity
CREATE POLICY "Students can view own activity"
ON activity_logs FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Teachers can view assigned students' activity
CREATE POLICY "Teachers can view assigned students activity"
ON activity_logs FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all activity
CREATE POLICY "Management can view all activity"
ON activity_logs FOR SELECT
TO authenticated
USING (is_management());

-- =====================================================
-- POINTS POLICIES
-- =====================================================

-- Students can view their own points
CREATE POLICY "Students can view own points"
ON points FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Teachers can view assigned students' points
CREATE POLICY "Teachers can view assigned students points"
ON points FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all points
CREATE POLICY "Management can view all points"
ON points FOR SELECT
TO authenticated
USING (is_management());

-- System updates points via trigger (no direct user update)
-- Points table doesn't need UPDATE policy for users

-- =====================================================
-- STREAKS POLICIES
-- =====================================================

-- Students can view their own streaks
CREATE POLICY "Students can view own streaks"
ON streaks FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Teachers can view assigned students' streaks
CREATE POLICY "Teachers can view assigned students streaks"
ON streaks FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all streaks
CREATE POLICY "Management can view all streaks"
ON streaks FOR SELECT
TO authenticated
USING (is_management());

-- =====================================================
-- BADGES POLICIES
-- =====================================================

-- Students can view their own badges
CREATE POLICY "Students can view own badges"
ON badges FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Teachers can view assigned students' badges
CREATE POLICY "Teachers can view assigned students badges"
ON badges FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all badges
CREATE POLICY "Management can view all badges"
ON badges FOR SELECT
TO authenticated
USING (is_management());

-- Service role inserts badges (via triggers/functions)

-- =====================================================
-- AI_INSIGHTS POLICIES
-- =====================================================

-- Students can view their own insights
CREATE POLICY "Students can view own insights"
ON ai_insights FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Students can mark their own insights as read
CREATE POLICY "Students can mark own insights read"
ON ai_insights FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Teachers can view assigned students' insights
CREATE POLICY "Teachers can view assigned students insights"
ON ai_insights FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all insights
CREATE POLICY "Management can view all insights"
ON ai_insights FOR SELECT
TO authenticated
USING (is_management());

-- =====================================================
-- ASSIGNMENTS POLICIES
-- =====================================================

-- Teachers can view their own assignments
CREATE POLICY "Teachers can view own assignments"
ON assignments FOR SELECT
TO authenticated
USING (teacher_id = auth.uid());

-- Students can see who their teachers are
CREATE POLICY "Students can view their assignments"
ON assignments FOR SELECT
TO authenticated
USING (student_id = auth.uid());

-- Management can view all assignments
CREATE POLICY "Management can view all assignments"
ON assignments FOR SELECT
TO authenticated
USING (is_management());

-- Teachers can create assignments (assign students)
CREATE POLICY "Teachers can create assignments"
ON assignments FOR INSERT
TO authenticated
WITH CHECK (
    teacher_id = auth.uid() 
    AND get_user_role() = 'teacher'
);

-- Teachers can remove their assignments
CREATE POLICY "Teachers can delete own assignments"
ON assignments FOR DELETE
TO authenticated
USING (
    teacher_id = auth.uid() 
    AND get_user_role() = 'teacher'
);

-- Management can manage all assignments
CREATE POLICY "Management can manage assignments"
ON assignments FOR ALL
TO authenticated
USING (is_management())
WITH CHECK (is_management());

-- =====================================================
-- DAILY_SUMMARIES POLICIES
-- =====================================================

-- Students can view their own summaries
CREATE POLICY "Students can view own summaries"
ON daily_summaries FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Teachers can view assigned students' summaries
CREATE POLICY "Teachers can view assigned students summaries"
ON daily_summaries FOR SELECT
TO authenticated
USING (
    is_teacher_of(user_id) 
    AND get_user_role() = 'teacher'
);

-- Management can view all summaries
CREATE POLICY "Management can view all summaries"
ON daily_summaries FOR SELECT
TO authenticated
USING (is_management());

-- =====================================================
-- INSTITUTIONS POLICIES
-- =====================================================

-- All authenticated users can view institutions
CREATE POLICY "Authenticated can view institutions"
ON institutions FOR SELECT
TO authenticated
USING (true);

-- Only management can modify institutions
CREATE POLICY "Management can manage institutions"
ON institutions FOR ALL
TO authenticated
USING (is_management())
WITH CHECK (is_management());

-- =====================================================
-- GRANT PERMISSIONS FOR REALTIME
-- =====================================================

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE points;
ALTER PUBLICATION supabase_realtime ADD TABLE streaks;
ALTER PUBLICATION supabase_realtime ADD TABLE badges;
ALTER PUBLICATION supabase_realtime ADD TABLE ai_insights;
ALTER PUBLICATION supabase_realtime ADD TABLE activity_logs;
