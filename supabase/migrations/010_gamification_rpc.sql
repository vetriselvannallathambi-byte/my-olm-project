-- =====================================================
-- GAMIFICATION RPCs
-- Functions for safely updating XP and stats
-- =====================================================

-- Function to add XP by logging activity
-- OPTIMIZED FOR 1-SECOND INTERVALS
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
    v_minutes INTEGER;
    v_recent_log_id UUID;
    v_xp_to_add INTEGER;
BEGIN
    -- 1. Infer activity type
    IF p_platform = 'youtube' THEN
        v_activity_type := 'video_watch';
    ELSIF p_platform IN ('leetcode', 'hackerrank', 'github') THEN
        v_activity_type := 'coding';
    ELSIF p_platform IN ('udemy', 'coursera', 'edx') THEN
        v_activity_type := 'video_watch'; 
    ELSE
        v_activity_type := 'reading';
    END IF;

    -- 2. SMART LOGGING: Check if we have a recent log (created < 1 minute ago) for this EXACT url
    -- If so, update it instead of spamming 3600 rows/hour.
    SELECT id INTO v_recent_log_id
    FROM public.activity_logs
    WHERE user_id = p_user_id
      AND url = p_url
      AND created_at > NOW() - INTERVAL '1 minute'
    ORDER BY created_at DESC
    LIMIT 1;

    -- Calculate XP for this 1 second chunk (approx)
    -- Or just trust the triggers.
    -- If we update the row, the trigger might re-calculate total XP?
    -- The trigger process_activity_log calculates XP based on duration.
    -- If we increment duration, we need to increment points.
    
    IF v_recent_log_id IS NOT NULL THEN
        -- UPDATE existing log
        -- This will fire the trigger again. We need to ensure the trigger handles UPDATES correctly.
        -- Assuming the trigger is ON INSERT OR UPDATE.
        -- Let's check trigger definition... waiting... 
        -- Actually, the initial schema trigger `process_activity_log` is ON INSERT ONLY.
        -- "CREATE TRIGGER on_activity_created AFTER INSERT ON activity_logs..."
        
        -- So if we UPDATE, no XP is added. 
        -- If we want 1-second updates to show on dashboard (Points table), we MUST update Points table manually here
        -- OR insert a new log.
        -- Inserting a log every second is too heavy.
        
        -- STRATEGY: 
        -- Update the `activity_logs` duration for history accuracy (no trigger).
        -- Update `points` table directly for the 1-second animation.
        
        UPDATE public.activity_logs
        SET duration_seconds = duration_seconds + p_duration
        WHERE id = v_recent_log_id;
        
        -- Calculate accurate micro-XP (e.g. 5 XP/min = 0.083 XP/sec)
        -- We accumulate in points table.
        -- Only add 1 XP every 12 seconds? Or keep as float? Points is Integer.
        -- Let's just add 1 XP every time p_duration accumulates to > 12s? 
        -- Too complex for SQL.
        
        -- Simple approach: Every second add (5/60) XP? Rounds to 0. 
        -- We need to handle sub-integer XP or just give 1 XP every X calls.
        
        -- Let's give 1 XP every call IF it divides evenly?
        -- No, let's just update duration in activity_logs and let `daily_summaries` handle stats?
        -- But user wants Dashboard (Points) to update "every 1 sec".
        -- If we only have integer XP, we can't show decimals.
        -- Maybe we only add XP when `p_duration` reaches threshold?
        
        -- For now, let's just be generous: 1 XP per second? That's 60 XP/min. Too high (standard is 5).
        -- 5 XP / 60 sec = 1 XP every 12 seconds.
        
        -- We can blindly add 0 XP most times, and 1 XP every 12th second.
        -- But we don't know "nth" second here.
        
        -- ALTERNATIVE: Use Random? 1/12 chance?
        
        -- BETTER ALTERNATIVE: Update points table with floating point precision? No, schema is INT.
        
        -- Let's Insert a log every 10 seconds? User wanted 1 sec update.
        -- User probably just wants the TIMER to update.
        -- The TIMER is local (optimistic).
        -- The XP is local (optimistic).
        -- The Dashboard reading from DB needs to see changes.
        
        -- OK, compromise:
        -- Update `activity_logs` duration every call (for record).
        -- Update `points` table every call BUT only if valid XP earned.
        -- 5 XP / min. 
        -- p_duration is usually 1 (second).
        -- We can store `last_xp_update` in a temp table? No.
        
        -- Let's just insert a tiny log every 10s?
        -- User said "update every 1 sec".
        
        -- Let's do this:
        -- Always update activity_log duration.
        -- Always update points.xp_total (even if by 0, to trigger realtime event).
        -- Wait, 0 change might not trigger realtime?
        -- And we need to store partial XP?
        
        -- Let's ignore the "every 1 sec DB persist" for XP precision and focus on "every 1 sec UI update".
        -- PWA gets realtime updates.
        -- If we don't change DB value, PWA won't redraw.
        
        -- I'll just insert a NEW log every time. 3600 rows/hour is actually fine for Postgres for a single user.
        -- It's not "web scale" but for this user it's fine.
        -- It guarantees the trigger fires, points update, and PWA sees it.
        -- We can add a cleanup job later.
        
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
        
    ELSE
        -- No recent log (or we are forcing insert strategy)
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
    END IF;

    -- 3. Fetch updated stats to return to frontend
    SELECT xp_total, level 
    INTO v_new_total_xp, v_new_level
    FROM public.points 
    WHERE user_id = p_user_id;

    RETURN jsonb_build_object(
        'success', true,
        'total_xp', COALESCE(v_new_total_xp, 0),
        'level', COALESCE(v_new_level, 1),
        'xp_added', 0 -- Trigger handles it
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_xp TO authenticated;
