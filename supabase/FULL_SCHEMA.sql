-- =====================================================
-- OLM - FULL DATABASE SCHEMA
-- Run this single file to set up the entire database
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. CORE TABLES
-- =====================================================

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'management')),
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Points/XP table
CREATE TABLE IF NOT EXISTS public.points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    xp_total INTEGER DEFAULT 0,
    xp_today INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    last_xp_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Streaks table
CREATE TABLE IF NOT EXISTS public.streaks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_active_date DATE,
    streak_start_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activity logs table
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    url TEXT,
    page_title TEXT,
    activity_type TEXT DEFAULT 'general',
    duration_seconds INTEGER DEFAULT 0,
    distractions INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Badges table
CREATE TABLE IF NOT EXISTS public.badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    badge_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    earned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, badge_type)
);

-- AI Insights table
CREATE TABLE IF NOT EXISTS public.ai_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    insight_type TEXT NOT NULL,
    message TEXT NOT NULL,
    risk_score DECIMAL(3,2) DEFAULT 0,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sessions table
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    duration_seconds INTEGER DEFAULT 0,
    xp_earned INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily summaries
CREATE TABLE IF NOT EXISTS public.daily_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    summary_date DATE NOT NULL,
    total_duration INTEGER DEFAULT 0,
    total_xp INTEGER DEFAULT 0,
    platforms_used JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, summary_date)
);

-- Assignments (for teachers)
CREATE TABLE IF NOT EXISTS public.assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    xp_reward INTEGER DEFAULT 50,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assignment submissions
CREATE TABLE IF NOT EXISTS public.assignment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(assignment_id, student_id)
);

-- Blocked sites (for focus mode)
CREATE TABLE IF NOT EXISTS public.blocked_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_pattern TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Allowed sites (educational)
CREATE TABLE IF NOT EXISTS public.allowed_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_pattern TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blocked access logs
CREATE TABLE IF NOT EXISTS public.blocked_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
    url TEXT NOT NULL,
    blocked_pattern TEXT,
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_badges_user_id ON public.badges(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_date ON public.daily_summaries(user_id, summary_date);

-- =====================================================
-- 3. ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allowed_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_access_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 4. RLS POLICIES
-- =====================================================

-- Profiles
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Teachers can read student profiles" ON public.profiles FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Points
CREATE POLICY "Users can read own points" ON public.points FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own points" ON public.points FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own points" ON public.points FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Teachers can read points" ON public.points FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Streaks
CREATE POLICY "Users can read own streaks" ON public.streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own streaks" ON public.streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own streaks" ON public.streaks FOR UPDATE USING (auth.uid() = user_id);

-- Activity Logs
CREATE POLICY "Users can read own activity" ON public.activity_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own activity" ON public.activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Teachers can read student activity" ON public.activity_logs FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Badges
CREATE POLICY "Users can read own badges" ON public.badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own badges" ON public.badges FOR INSERT WITH CHECK (auth.uid() = user_id);

-- AI Insights
CREATE POLICY "Users can read own insights" ON public.ai_insights FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own insights" ON public.ai_insights FOR UPDATE USING (auth.uid() = user_id);

-- Sessions
CREATE POLICY "Users can manage own sessions" ON public.sessions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Teachers can read sessions" ON public.sessions FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Daily Summaries
CREATE POLICY "Users can manage own summaries" ON public.daily_summaries FOR ALL USING (auth.uid() = user_id);

-- Assignments
CREATE POLICY "Teachers can manage assignments" ON public.assignments FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));
CREATE POLICY "Students can read assignments" ON public.assignments FOR SELECT USING (is_active = true);

-- Assignment Submissions
CREATE POLICY "Students can manage own submissions" ON public.assignment_submissions FOR ALL USING (auth.uid() = student_id);
CREATE POLICY "Teachers can read submissions" ON public.assignment_submissions FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Blocked/Allowed Sites (public read)
CREATE POLICY "Everyone can read blocked sites" ON public.blocked_sites FOR SELECT USING (true);
CREATE POLICY "Everyone can read allowed sites" ON public.allowed_sites FOR SELECT USING (true);
CREATE POLICY "Teachers can manage blocked sites" ON public.blocked_sites FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));
CREATE POLICY "Teachers can manage allowed sites" ON public.allowed_sites FOR ALL 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Blocked Access Logs
CREATE POLICY "Students can log blocked access" ON public.blocked_access_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Teachers can view blocked logs" ON public.blocked_access_logs FOR SELECT 
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- =====================================================
-- 5. TRIGGERS
-- =====================================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, display_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'role', 'student')
    );
    
    INSERT INTO public.points (user_id) VALUES (NEW.id);
    INSERT INTO public.streaks (user_id) VALUES (NEW.id);
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Process activity log (calculate XP)
CREATE OR REPLACE FUNCTION public.process_activity_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_xp_earned INTEGER;
    v_minutes INTEGER;
BEGIN
    v_minutes := GREATEST(1, NEW.duration_seconds / 60);
    v_xp_earned := v_minutes * 5;
    
    -- Update points
    UPDATE public.points
    SET 
        xp_total = xp_total + v_xp_earned,
        xp_today = CASE 
            WHEN last_xp_date = CURRENT_DATE THEN xp_today + v_xp_earned
            ELSE v_xp_earned
        END,
        last_xp_date = CURRENT_DATE,
        level = 1 + (xp_total + v_xp_earned) / 500,
        updated_at = NOW()
    WHERE user_id = NEW.user_id;
    
    -- Update streak
    UPDATE public.streaks
    SET 
        current_streak = CASE
            WHEN last_active_date = CURRENT_DATE - INTERVAL '1 day' THEN current_streak + 1
            WHEN last_active_date = CURRENT_DATE THEN current_streak
            ELSE 1
        END,
        longest_streak = GREATEST(longest_streak, current_streak),
        last_active_date = CURRENT_DATE,
        updated_at = NOW()
    WHERE user_id = NEW.user_id;
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_activity_created ON public.activity_logs;
CREATE TRIGGER on_activity_created
    AFTER INSERT ON public.activity_logs
    FOR EACH ROW EXECUTE FUNCTION public.process_activity_log();

-- =====================================================
-- 6. RPC FUNCTIONS
-- =====================================================

-- Add XP function
CREATE OR REPLACE FUNCTION public.add_xp(
    p_user_id UUID,
    p_xp_amount INTEGER,
    p_platform TEXT,
    p_duration INTEGER,
    p_url TEXT DEFAULT 'unknown',
    p_title TEXT DEFAULT 'Study Session'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_activity_type TEXT;
    v_new_total_xp INTEGER;
    v_new_level INTEGER;
BEGIN
    IF p_platform = 'youtube' THEN
        v_activity_type := 'video_watch';
    ELSIF p_platform IN ('leetcode', 'hackerrank', 'github') THEN
        v_activity_type := 'coding';
    ELSE
        v_activity_type := 'reading';
    END IF;
    
    INSERT INTO public.activity_logs (
        user_id, platform, url, page_title, activity_type, duration_seconds
    ) VALUES (
        p_user_id, p_platform, p_url, p_title, v_activity_type, p_duration
    );
    
    SELECT xp_total, level INTO v_new_total_xp, v_new_level
    FROM public.points WHERE user_id = p_user_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'total_xp', COALESCE(v_new_total_xp, 0),
        'level', COALESCE(v_new_level, 1)
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_xp TO authenticated;

-- =====================================================
-- 7. SEED DATA
-- =====================================================

-- Blocked sites
INSERT INTO public.blocked_sites (url_pattern, category, description) VALUES
    ('facebook.com', 'social', 'Social Media'),
    ('instagram.com', 'social', 'Social Media'),
    ('twitter.com', 'social', 'Social Media'),
    ('tiktok.com', 'social', 'Social Media'),
    ('reddit.com', 'social', 'Social Forums'),
    ('netflix.com', 'entertainment', 'Streaming'),
    ('twitch.tv', 'entertainment', 'Streaming'),
    ('hulu.com', 'entertainment', 'Streaming'),
    ('disneyplus.com', 'entertainment', 'Streaming')
ON CONFLICT (url_pattern) DO NOTHING;

-- Allowed sites
INSERT INTO public.allowed_sites (url_pattern, category, description) VALUES
    ('coursera.org', 'education', 'Online Courses'),
    ('udemy.com', 'education', 'Online Courses'),
    ('edx.org', 'education', 'Online Courses'),
    ('khanacademy.org', 'education', 'K-12 Education'),
    ('nptel.ac.in', 'education', 'Higher Education'),
    ('stackoverflow.com', 'reference', 'Programming Q&A'),
    ('github.com', 'development', 'Code Hosting'),
    ('wikipedia.org', 'reference', 'Encyclopedia'),
    ('leetcode.com', 'practice', 'Coding Practice'),
    ('hackerrank.com', 'practice', 'Coding Practice'),
    ('freecodecamp.org', 'education', 'Free Coding')
ON CONFLICT (url_pattern) DO NOTHING;

-- =====================================================
-- 8. ENABLE REALTIME
-- =====================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.points;
ALTER PUBLICATION supabase_realtime ADD TABLE public.streaks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.badges;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_insights;

SELECT 'SUCCESS: OLM database schema created!' as status;
