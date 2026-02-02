-- =====================================================
-- OLM - CREATE ASSIGNMENTS TABLE AND POLICIES
-- Run this in Supabase SQL Editor
-- =====================================================

-- Create assignments table if not exists
CREATE TABLE IF NOT EXISTS public.assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(teacher_id, student_id)
);

-- Enable RLS
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON public.assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignments_student ON public.assignments(student_id);

-- RLS Policies for assignments
DROP POLICY IF EXISTS "Teachers can view own assignments" ON public.assignments;
DROP POLICY IF EXISTS "Teachers can create assignments" ON public.assignments;
DROP POLICY IF EXISTS "Teachers can delete own assignments" ON public.assignments;

CREATE POLICY "Teachers can view own assignments" ON public.assignments
    FOR SELECT USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can create assignments" ON public.assignments
    FOR INSERT WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can delete own assignments" ON public.assignments
    FOR DELETE USING (auth.uid() = teacher_id);

-- Allow teachers to view student profiles
DROP POLICY IF EXISTS "Teachers can view student profiles" ON public.profiles;
CREATE POLICY "Teachers can view student profiles" ON public.profiles
    FOR SELECT USING (
        role = 'student' OR auth.uid() = id
    );

-- Allow teachers to view student points
DROP POLICY IF EXISTS "Teachers can view student points" ON public.points;
CREATE POLICY "Teachers can view student points" ON public.points
    FOR SELECT USING (true);

-- Allow teachers to view student streaks
DROP POLICY IF EXISTS "Teachers can view student streaks" ON public.streaks;
CREATE POLICY "Teachers can view student streaks" ON public.streaks
    FOR SELECT USING (true);

-- Grant permissions
GRANT ALL ON public.assignments TO authenticated;

-- Enable realtime for assignments
ALTER PUBLICATION supabase_realtime ADD TABLE public.assignments;

SELECT 'SUCCESS: Assignments table and policies created!' as status;
