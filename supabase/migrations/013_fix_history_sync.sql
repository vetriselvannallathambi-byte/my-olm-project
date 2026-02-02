-- =====================================================
-- FIX HISTORY SYNC & DUPLICATION
-- Restores smart logging to coalesce updates and fixes XP calc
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
    v_xp_delta INTEGER;
    v_recent_log_id UUID;
    v_recent_duration INTEGER;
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

    -- 3. Calculate Target XP for this duration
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
    
    -- Minimum 1 XP if duration > 0 and calculation yielded 0 (but only for total, handled differently in delta)
    IF p_duration > 0 AND v_xp_earned = 0 THEN
        -- Only grant the 'pity point' if we are not updating (to avoid giving 1 pt every second)
        -- Handled in logic below
    END IF;

    -- 4. Smart Logging Logic
    -- Check for recent log for same URL (< 2 minutes old)
    SELECT id, duration_seconds INTO v_recent_log_id, v_recent_duration
    FROM public.activity_logs
    WHERE user_id = p_user_id
      AND url = p_url
      AND created_at > NOW() - INTERVAL '2 minutes'
    ORDER BY created_at DESC
    LIMIT 1;

    -- DECISION: Update or Insert?
    IF v_recent_log_id IS NOT NULL AND p_duration > v_recent_duration THEN
        -- UPDATE Strategy
        -- The extension sends accumulated duration (30 -> 60). We update the record.
        
        UPDATE public.activity_logs
        SET duration_seconds = p_duration,
            page_title = p_title -- Update title if it changed
        WHERE id = v_recent_log_id;
        
        -- Calculate XP Delta
        -- New XP - Old XP (re-calculated using same formula roughly)
        -- To keep it simple and safe: We just add the *difference* in simple terms?
        -- No, formula is complex. 
        -- Approximation: We assume previous calls added accumulated XP.
        -- So we simply add (New_Calculated_XP - XP_We_Likely_Added_Before).
        -- BUT we don't know what we added before.
        
        -- Better Strategy:
        -- Trust the p_xp_amount sent by client? No, insecure.
        
        -- We just accept that integer division makes this "stepped".
        -- 30s -> 0 XP. 60s -> 5 XP. 
        -- Previous: 0. New: 5. Delta: 5.
        -- 35s -> 0 XP. 40s -> 0 XP.
        -- Delta is usually 0 until minute boundary.
        
        DECLARE
            v_old_calc_xp INTEGER;
        BEGIN
             v_old_calc_xp := (v_recent_duration / 60) * 5;
             -- Apply same bonus logic if needed, or simple approx
             IF v_activity_type = 'coding' THEN v_old_calc_xp := v_old_calc_xp + GREATEST(1, v_recent_duration / 120); END IF;
             IF v_current_streak >= 7 THEN v_old_calc_xp := FLOOR(v_old_calc_xp * 1.5);
             ELSIF v_current_streak >= 3 THEN v_old_calc_xp := FLOOR(v_old_calc_xp * 1.25); END IF;
             
             v_xp_delta := GREATEST(0, v_xp_earned - v_old_calc_xp);
        END;

    ELSE
        -- INSERT Strategy
        -- Either no recent log, OR duration was reset (e.g. 60 -> 1)
        
        -- If duration > 0 and XP is 0, give 1 pity point
        IF p_duration > 0 AND v_xp_earned = 0 THEN
             v_xp_earned := 1;
        END IF;
        
        v_xp_delta := v_xp_earned;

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

    -- 5. Update points
    UPDATE points
    SET 
        xp_total = xp_total + v_xp_delta,
        xp_today = CASE 
            WHEN last_xp_earned_at::DATE = CURRENT_DATE THEN xp_today + v_xp_delta
            ELSE v_xp_delta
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
        'xp_earned', v_xp_delta,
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
