-- =====================================================
-- OLM - REAL-TIME TRACKING SYSTEM
-- Complete database setup for role-based tracking
-- Run this in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- 1. CORE TABLES
-- =====================================================

-- Profiles table (ensure exists with role)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'management')),
    institution_id UUID,
    timezone TEXT DEFAULT 'UTC',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Points table (student XP tracking)
CREATE TABLE IF NOT EXISTS public.points (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    xp_total INTEGER DEFAULT 0,
    xp_today INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    last_xp_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Streaks table
CREATE TABLE IF NOT EXISTS public.streaks (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_active_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. REAL-TIME TRACKING TABLES
-- =====================================================

-- Learning sessions table
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    total_duration INTEGER DEFAULT 0,
    total_xp INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activity logs for real-time tracking
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    url TEXT,
    title TEXT,
    duration_seconds INTEGER DEFAULT 0,
    xp_earned INTEGER DEFAULT 0,
    activity_type TEXT DEFAULT 'learning',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assignments table (teacher-student links)
CREATE TABLE IF NOT EXISTS public.assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(teacher_id, student_id)
);

-- =====================================================
-- 3. INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_session ON public.activity_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_active ON public.sessions(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON public.assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignments_student ON public.assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- =====================================================
-- 4. ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (clean slate)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view student profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own points" ON public.points;
DROP POLICY IF EXISTS "Users can update own points" ON public.points;
DROP POLICY IF EXISTS "Teachers can view student points" ON public.points;
DROP POLICY IF EXISTS "Users can view own streaks" ON public.streaks;
DROP POLICY IF EXISTS "Users can update own streaks" ON public.streaks;
DROP POLICY IF EXISTS "Teachers can view student streaks" ON public.streaks;
DROP POLICY IF EXISTS "Users can manage own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Teachers can view student sessions" ON public.sessions;
DROP POLICY IF EXISTS "Students can insert activity" ON public.activity_logs;
DROP POLICY IF EXISTS "Users can view own activity" ON public.activity_logs;
DROP POLICY IF EXISTS "Teachers can view student activity" ON public.activity_logs;
DROP POLICY IF EXISTS "Teachers can view own assignments" ON public.assignments;
DROP POLICY IF EXISTS "Teachers can create assignments" ON public.assignments;
DROP POLICY IF EXISTS "Teachers can delete own assignments" ON public.assignments;

-- PROFILES POLICIES
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Anyone can view student profiles" ON public.profiles
    FOR SELECT USING (role = 'student');

-- POINTS POLICIES
CREATE POLICY "Users can view own points" ON public.points
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own points" ON public.points
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view student points" ON public.points
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.assignments 
            WHERE teacher_id = auth.uid() AND student_id = points.user_id
        )
    );

-- STREAKS POLICIES
CREATE POLICY "Users can view own streaks" ON public.streaks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own streaks" ON public.streaks
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view student streaks" ON public.streaks
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.assignments 
            WHERE teacher_id = auth.uid() AND student_id = streaks.user_id
        )
    );

-- SESSIONS POLICIES
CREATE POLICY "Users can manage own sessions" ON public.sessions
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view student sessions" ON public.sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.assignments 
            WHERE teacher_id = auth.uid() AND student_id = sessions.user_id
        )
    );

-- ACTIVITY LOGS POLICIES (ONLY STUDENTS CAN INSERT)
CREATE POLICY "Students can insert activity" ON public.activity_logs
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'student'
        )
    );

CREATE POLICY "Users can view own activity" ON public.activity_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view student activity" ON public.activity_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.assignments 
            WHERE teacher_id = auth.uid() AND student_id = activity_logs.user_id
        )
    );

-- ASSIGNMENTS POLICIES
CREATE POLICY "Teachers can view own assignments" ON public.assignments
    FOR SELECT USING (auth.uid() = teacher_id);

CREATE POLICY "Teachers can create assignments" ON public.assignments
    FOR INSERT WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can delete own assignments" ON public.assignments
    FOR DELETE USING (auth.uid() = teacher_id);

-- =====================================================
-- 5. AUTO-CREATE PROFILE TRIGGER
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, display_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'role', 'student')
    )
    ON CONFLICT (id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        role = EXCLUDED.role;
    
    -- Only create points/streaks for students
    IF COALESCE(NEW.raw_user_meta_data->>'role', 'student') = 'student' THEN
        INSERT INTO public.points (user_id, xp_total, xp_today, level)
        VALUES (NEW.id, 0, 0, 1)
        ON CONFLICT (user_id) DO NOTHING;
        
        INSERT INTO public.streaks (user_id, current_streak, longest_streak)
        VALUES (NEW.id, 0, 0)
        ON CONFLICT (user_id) DO NOTHING;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 6. HELPER FUNCTIONS
-- =====================================================

-- Function to update XP (called from extension)
CREATE OR REPLACE FUNCTION public.add_xp(
    p_user_id UUID,
    p_xp_amount INTEGER,
    p_platform TEXT,
    p_duration INTEGER,
    p_session_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_profile RECORD;
    v_current_points RECORD;
    v_new_xp INTEGER;
    v_new_level INTEGER;
    v_today DATE := CURRENT_DATE;
BEGIN
    -- Verify user is a student
    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    IF v_profile.role != 'student' THEN
        RETURN json_build_object('success', false, 'error', 'Only students can earn XP');
    END IF;
    
    -- Get current points
    SELECT * INTO v_current_points FROM public.points WHERE user_id = p_user_id;
    
    -- Calculate new totals
    v_new_xp := COALESCE(v_current_points.xp_total, 0) + p_xp_amount;
    
    -- Calculate level (simple formula)
    v_new_level := GREATEST(1, FLOOR(v_new_xp / 500) + 1);
    
    -- Update or insert points
    INSERT INTO public.points (user_id, xp_total, xp_today, level, last_xp_date)
    VALUES (p_user_id, p_xp_amount, p_xp_amount, v_new_level, v_today)
    ON CONFLICT (user_id) DO UPDATE SET
        xp_total = points.xp_total + p_xp_amount,
        xp_today = CASE 
            WHEN points.last_xp_date = v_today THEN points.xp_today + p_xp_amount
            ELSE p_xp_amount
        END,
        level = v_new_level,
        last_xp_date = v_today,
        updated_at = NOW();
    
    -- Log the activity
    INSERT INTO public.activity_logs (user_id, session_id, platform, duration_seconds, xp_earned)
    VALUES (p_user_id, p_session_id, p_platform, p_duration, p_xp_amount);
    
    -- Update streak
    INSERT INTO public.streaks (user_id, current_streak, longest_streak, last_active_date)
    VALUES (p_user_id, 1, 1, v_today)
    ON CONFLICT (user_id) DO UPDATE SET
        current_streak = CASE
            WHEN streaks.last_active_date = v_today - 1 THEN streaks.current_streak + 1
            WHEN streaks.last_active_date = v_today THEN streaks.current_streak
            ELSE 1
        END,
        longest_streak = GREATEST(
            streaks.longest_streak,
            CASE
                WHEN streaks.last_active_date = v_today - 1 THEN streaks.current_streak + 1
                ELSE 1
            END
        ),
        last_active_date = v_today;
    
    RETURN json_build_object(
        'success', true,
        'xp_earned', p_xp_amount,
        'xp_total', v_new_xp,
        'level', v_new_level
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 7. ENABLE REALTIME
-- =====================================================

-- Enable realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.points;
ALTER PUBLICATION supabase_realtime ADD TABLE public.streaks;

-- Grant permissions
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.points TO authenticated;
GRANT ALL ON public.streaks TO authenticated;
GRANT ALL ON public.sessions TO authenticated;
GRANT ALL ON public.activity_logs TO authenticated;
GRANT ALL ON public.assignments TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_xp TO authenticated;

SELECT 'SUCCESS: Real-time tracking system is ready!' as status;
