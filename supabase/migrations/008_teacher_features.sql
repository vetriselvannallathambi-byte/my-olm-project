-- =====================================================
-- TEACHER FEATURES - Additional Tables
-- =====================================================

-- Teacher settings table
CREATE TABLE IF NOT EXISTS public.teacher_settings (
    teacher_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    settings JSONB DEFAULT '{"email_at_risk": true, "weekly_summary": true, "milestone_notifications": false, "daily_digest": false}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teacher messages to students
CREATE TABLE IF NOT EXISTS public.teacher_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'check_in' CHECK (type IN ('check_in', 'celebration', 'reminder', 'goal')),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student goals set by teachers
CREATE TABLE IF NOT EXISTS public.student_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    goals JSONB NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Student pairing for peer support
CREATE TABLE IF NOT EXISTS public.student_pairs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    at_risk_student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    active_student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'ended')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE public.teacher_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_pairs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Teachers manage own settings" ON public.teacher_settings
    FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers manage own messages" ON public.teacher_messages
    FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Students can view messages to them" ON public.teacher_messages
    FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Teachers manage goals" ON public.student_goals
    FOR ALL USING (auth.uid() = teacher_id);

CREATE POLICY "Students view their goals" ON public.student_goals
    FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Teachers manage pairs" ON public.student_pairs
    FOR ALL USING (auth.uid() = teacher_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_messages_student ON public.teacher_messages(student_id);
CREATE INDEX IF NOT EXISTS idx_goals_student ON public.student_goals(student_id);

-- Grant permissions
GRANT ALL ON public.teacher_settings TO authenticated;
GRANT ALL ON public.teacher_messages TO authenticated;
GRANT ALL ON public.student_goals TO authenticated;
GRANT ALL ON public.student_pairs TO authenticated;

SELECT 'SUCCESS: Teacher feature tables created!' as status;
