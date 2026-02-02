-- =====================================================
-- ONLINE LEARNING MOTIVATION - DATABASE SCHEMA
-- Supabase PostgreSQL Migration
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLE: profiles
-- User profiles with role-based access
-- =====================================================
CREATE TABLE profiles (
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

-- Index for faster role-based queries
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_institution ON profiles(institution_id);

-- =====================================================
-- TABLE: institutions
-- Organizations/Schools using the platform
-- =====================================================
CREATE TABLE institutions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    domain TEXT,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- TABLE: assignments
-- Teacher-Student relationships
-- =====================================================
CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(teacher_id, student_id)
);

CREATE INDEX idx_assignments_teacher ON assignments(teacher_id);
CREATE INDEX idx_assignments_student ON assignments(student_id);

-- =====================================================
-- TABLE: activity_logs
-- Learning activity records from browser extension
-- =====================================================
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN (
        'youtube', 'udemy', 'coursera', 'khan_academy', 
        'google_docs', 'linkedin_learning', 'skillshare',
        'edx', 'pluralsight', 'other'
    )),
    url TEXT NOT NULL,
    page_title TEXT,
    activity_type TEXT NOT NULL CHECK (activity_type IN (
        'video_watch', 'reading', 'quiz', 'coding', 'documentation', 'other'
    )),
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    idle_seconds INTEGER NOT NULL DEFAULT 0,
    distractions INTEGER NOT NULL DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    session_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for analytics queries
CREATE INDEX idx_activity_user ON activity_logs(user_id);
CREATE INDEX idx_activity_created ON activity_logs(created_at DESC);
CREATE INDEX idx_activity_user_date ON activity_logs(user_id, created_at DESC);
CREATE INDEX idx_activity_platform ON activity_logs(platform);

-- =====================================================
-- TABLE: points
-- XP and level tracking
-- =====================================================
CREATE TABLE points (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    xp_total INTEGER NOT NULL DEFAULT 0,
    xp_today INTEGER NOT NULL DEFAULT 0,
    xp_this_week INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    last_xp_earned_at TIMESTAMPTZ,
    last_level_up_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_points_user ON points(user_id);
CREATE INDEX idx_points_level ON points(level DESC);
CREATE INDEX idx_points_xp ON points(xp_total DESC);

-- =====================================================
-- TABLE: streaks
-- Daily learning streak tracking
-- =====================================================
CREATE TABLE streaks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    current_streak INTEGER NOT NULL DEFAULT 0,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    last_active_date DATE,
    streak_started_at DATE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_streaks_user ON streaks(user_id);
CREATE INDEX idx_streaks_current ON streaks(current_streak DESC);

-- =====================================================
-- TABLE: badges
-- Achievement badges earned by users
-- =====================================================
CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    badge_type TEXT NOT NULL CHECK (badge_type IN (
        'flame_starter',      -- 3-day streak
        'week_warrior',       -- 7-day streak
        'marathon_mind',      -- 30-day streak
        'speed_demon',        -- 2 hours in one session
        'focus_master',       -- 0 distractions in 1 hour
        'early_bird',         -- Learn before 8 AM
        'night_owl',          -- Learn after 10 PM
        'platform_explorer',  -- Used 5+ platforms
        'first_steps',        -- First learning session
        'century_club',       -- 100 hours total
        'level_5',            -- Reached level 5
        'level_10'            -- Reached level 10
    )),
    earned_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    UNIQUE(user_id, badge_type)
);

CREATE INDEX idx_badges_user ON badges(user_id);
CREATE INDEX idx_badges_type ON badges(badge_type);

-- =====================================================
-- TABLE: ai_insights
-- AI-generated motivational messages and predictions
-- =====================================================
CREATE TABLE ai_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    insight_type TEXT NOT NULL CHECK (insight_type IN (
        'motivation', 'warning', 'celebration', 'recommendation', 'dropout_risk'
    )),
    message TEXT NOT NULL,
    risk_score DECIMAL(3,2) CHECK (risk_score >= 0 AND risk_score <= 1),
    recommendations JSONB DEFAULT '[]',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_insights_user ON ai_insights(user_id);
CREATE INDEX idx_insights_unread ON ai_insights(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_insights_created ON ai_insights(created_at DESC);

-- =====================================================
-- TABLE: daily_summaries
-- Pre-aggregated daily statistics for performance
-- =====================================================
CREATE TABLE daily_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    summary_date DATE NOT NULL,
    total_duration_seconds INTEGER NOT NULL DEFAULT 0,
    total_sessions INTEGER NOT NULL DEFAULT 0,
    total_distractions INTEGER NOT NULL DEFAULT 0,
    platforms_used TEXT[] DEFAULT '{}',
    xp_earned INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, summary_date)
);

CREATE INDEX idx_daily_user ON daily_summaries(user_id);
CREATE INDEX idx_daily_date ON daily_summaries(summary_date DESC);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to calculate level from XP
CREATE OR REPLACE FUNCTION calculate_level(xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    RETURN CASE
        WHEN xp >= 20000 THEN 7
        WHEN xp >= 12000 THEN 6
        WHEN xp >= 7000 THEN 5
        WHEN xp >= 3500 THEN 4
        WHEN xp >= 1500 THEN 3
        WHEN xp >= 500 THEN 2
        ELSE 1
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get XP threshold for next level
CREATE OR REPLACE FUNCTION xp_for_next_level(current_level INTEGER)
RETURNS INTEGER AS $$
BEGIN
    RETURN CASE current_level
        WHEN 1 THEN 500
        WHEN 2 THEN 1500
        WHEN 3 THEN 3500
        WHEN 4 THEN 7000
        WHEN 5 THEN 12000
        WHEN 6 THEN 20000
        ELSE 99999
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate XP from activity
CREATE OR REPLACE FUNCTION calculate_activity_xp(
    duration_secs INTEGER,
    activity_type TEXT,
    distractions INTEGER,
    current_streak INTEGER
)
RETURNS INTEGER AS $$
DECLARE
    base_xp INTEGER;
    multiplier DECIMAL;
BEGIN
    -- Base XP: 5 XP per minute
    base_xp := (duration_secs / 60) * 5;
    
    -- Activity type bonus
    IF activity_type = 'quiz' THEN
        base_xp := base_xp + 50;
    ELSIF activity_type = 'coding' THEN
        base_xp := base_xp + 30;
    END IF;
    
    -- Multiplier starts at 1.0
    multiplier := 1.0;
    
    -- Streak bonus
    IF current_streak >= 7 THEN
        multiplier := multiplier + 0.5;
    ELSIF current_streak >= 3 THEN
        multiplier := multiplier + 0.25;
    END IF;
    
    -- Focus bonus (no distractions)
    IF distractions = 0 AND duration_secs >= 1800 THEN
        multiplier := multiplier + 0.25;
    END IF;
    
    RETURN FLOOR(base_xp * multiplier);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, email, display_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'role', 'student')
    );
    
    -- Initialize points record
    INSERT INTO points (user_id) VALUES (NEW.id);
    
    -- Initialize streaks record
    INSERT INTO streaks (user_id) VALUES (NEW.id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_points_updated_at
    BEFORE UPDATE ON points
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_streaks_updated_at
    BEFORE UPDATE ON streaks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger to process new activity and update gamification
CREATE OR REPLACE FUNCTION process_activity_log()
RETURNS TRIGGER AS $$
DECLARE
    current_streak_val INTEGER;
    calculated_xp INTEGER;
    new_total_xp INTEGER;
    new_level INTEGER;
    old_level INTEGER;
BEGIN
    -- Get current streak
    SELECT current_streak INTO current_streak_val
    FROM streaks WHERE user_id = NEW.user_id;
    
    -- Calculate XP for this activity
    calculated_xp := calculate_activity_xp(
        NEW.duration_seconds,
        NEW.activity_type,
        NEW.distractions,
        COALESCE(current_streak_val, 0)
    );
    
    -- Update points
    UPDATE points
    SET 
        xp_total = xp_total + calculated_xp,
        xp_today = CASE 
            WHEN last_xp_earned_at::DATE = CURRENT_DATE THEN xp_today + calculated_xp
            ELSE calculated_xp
        END,
        last_xp_earned_at = NOW()
    WHERE user_id = NEW.user_id
    RETURNING xp_total, level INTO new_total_xp, old_level;
    
    -- Calculate and update level if changed
    new_level := calculate_level(new_total_xp);
    IF new_level > old_level THEN
        UPDATE points
        SET level = new_level, last_level_up_at = NOW()
        WHERE user_id = NEW.user_id;
    END IF;
    
    -- Update streak
    UPDATE streaks
    SET 
        current_streak = CASE
            WHEN last_active_date = CURRENT_DATE THEN current_streak
            WHEN last_active_date = CURRENT_DATE - 1 THEN current_streak + 1
            ELSE 1
        END,
        longest_streak = GREATEST(longest_streak, 
            CASE
                WHEN last_active_date = CURRENT_DATE THEN current_streak
                WHEN last_active_date = CURRENT_DATE - 1 THEN current_streak + 1
                ELSE 1
            END
        ),
        last_active_date = CURRENT_DATE,
        streak_started_at = CASE
            WHEN last_active_date = CURRENT_DATE OR last_active_date = CURRENT_DATE - 1 
            THEN streak_started_at
            ELSE CURRENT_DATE
        END
    WHERE user_id = NEW.user_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_activity_created
    AFTER INSERT ON activity_logs
    FOR EACH ROW EXECUTE FUNCTION process_activity_log();

-- =====================================================
-- ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE points ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_summaries ENABLE ROW LEVEL SECURITY;
