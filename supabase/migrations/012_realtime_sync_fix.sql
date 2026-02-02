-- =====================================================
-- REALTIME SYNC FIX
-- Enable realtime for all tracking and gamification tables
-- =====================================================

-- Enable replica identity for all tables (safe to run multiple times)
ALTER TABLE points REPLICA IDENTITY FULL;
ALTER TABLE streaks REPLICA IDENTITY FULL;
ALTER TABLE badges REPLICA IDENTITY FULL;
ALTER TABLE activity_logs REPLICA IDENTITY FULL;
ALTER TABLE ai_insights REPLICA IDENTITY FULL;

-- Add tables to realtime publication only if not already present
-- Using DO block to handle gracefully
DO $$
BEGIN
    -- Add points if not already member
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE points;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Table points already in publication';
    END;
    
    -- Add streaks if not already member
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE streaks;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Table streaks already in publication';
    END;
    
    -- Add badges if not already member
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE badges;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Table badges already in publication';
    END;
    
    -- Add activity_logs if not already member
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE activity_logs;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Table activity_logs already in publication';
    END;
    
    -- Add ai_insights if not already member
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE ai_insights;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'Table ai_insights already in publication';
    END;
END $$;

-- =====================================================
-- FIX: Ensure points and streaks records exist on profile creation
-- This handles edge cases where initial records might be missing
-- =====================================================

CREATE OR REPLACE FUNCTION ensure_gamification_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Create points record if it doesn't exist
    INSERT INTO points (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    
    -- Create streaks record if it doesn't exist
    INSERT INTO streaks (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS ensure_gamification_on_profile ON profiles;

CREATE TRIGGER ensure_gamification_on_profile
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION ensure_gamification_records();

-- =====================================================
-- Improved add_xp function with better XP calculation
-- =====================================================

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
    v_old_level INTEGER;
    v_current_streak INTEGER;
    v_xp_earned INTEGER;
BEGIN
    -- 1. Infer activity type from platform
    IF p_platform = 'youtube' THEN
        v_activity_type := 'video_watch';
    ELSIF p_platform IN ('leetcode', 'hackerrank', 'github', 'codepen') THEN
        v_activity_type := 'coding';
    ELSIF p_platform IN ('udemy', 'coursera', 'edx', 'skillshare', 'linkedin') THEN
        v_activity_type := 'video_watch'; 
    ELSIF p_platform IN ('docs', 'medium', 'stackoverflow', 'dev') THEN
        v_activity_type := 'reading';
    ELSE
        v_activity_type := 'other';
    END IF;

    -- 2. Get current streak for bonus calculation
    SELECT current_streak INTO v_current_streak
    FROM streaks WHERE user_id = p_user_id;
    
    v_current_streak := COALESCE(v_current_streak, 0);

    -- 3. Calculate XP
    -- Base: 5 XP per minute
    v_xp_earned := (p_duration / 60) * 5;
    
    -- Bonus for coding activities
    IF v_activity_type = 'coding' THEN
        v_xp_earned := v_xp_earned + GREATEST(1, p_duration / 120);
    END IF;
    
    -- Streak bonus (up to 50% extra at 7+ day streak)
    IF v_current_streak >= 7 THEN
        v_xp_earned := FLOOR(v_xp_earned * 1.5);
    ELSIF v_current_streak >= 3 THEN
        v_xp_earned := FLOOR(v_xp_earned * 1.25);
    END IF;
    
    -- Minimum 1 XP if duration > 0
    IF p_duration > 0 AND v_xp_earned = 0 THEN
        v_xp_earned := 1;
    END IF;

    -- 4. Insert activity log
    INSERT INTO public.activity_logs (
        user_id,
        platform,
        url,
        page_title,
        activity_type,
        duration_seconds,
        distractions,
        created_at
    )
    VALUES (
        p_user_id,
        p_platform,
        p_url,
        p_title,
        v_activity_type,
        p_duration,
        0,
        NOW()
    );

    -- 5. Update points (triggers realtime update to dashboard)
    UPDATE points
    SET 
        xp_total = xp_total + v_xp_earned,
        xp_today = CASE 
            WHEN last_xp_earned_at::DATE = CURRENT_DATE THEN xp_today + v_xp_earned
            ELSE v_xp_earned
        END,
        last_xp_earned_at = NOW()
    WHERE user_id = p_user_id
    RETURNING xp_total, level INTO v_new_total_xp, v_old_level;

    -- 6. Calculate and update level if changed
    v_new_level := CASE
        WHEN v_new_total_xp >= 20000 THEN 7
        WHEN v_new_total_xp >= 12000 THEN 6
        WHEN v_new_total_xp >= 7000 THEN 5
        WHEN v_new_total_xp >= 3500 THEN 4
        WHEN v_new_total_xp >= 1500 THEN 3
        WHEN v_new_total_xp >= 500 THEN 2
        ELSE 1
    END;
    
    IF v_new_level > COALESCE(v_old_level, 1) THEN
        UPDATE points
        SET level = v_new_level, last_level_up_at = NOW()
        WHERE user_id = p_user_id;
    END IF;

    -- 7. Update streak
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
        last_active_date = CURRENT_DATE
    WHERE user_id = p_user_id;

    -- 8. Return result
    RETURN jsonb_build_object(
        'success', true,
        'xp_earned', v_xp_earned,
        'total_xp', COALESCE(v_new_total_xp, 0),
        'level', COALESCE(v_new_level, 1)
    );
    
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_xp TO authenticated;
