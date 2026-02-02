-- =====================================================
-- FIX RLS POLICIES FOR AUTO-HEALING
-- Allow users to insert their own records if missing
-- =====================================================

-- Allow users to insert their own profile (fixes "new row violates RLS" error)
CREATE POLICY "Users can insert own profile" 
ON profiles 
FOR INSERT 
WITH CHECK (auth.uid() = id);

-- Allow users to insert their own gamification data
CREATE POLICY "Users can insert own points" 
ON points 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert own streaks" 
ON streaks 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Optional: Clean up any half-created states (safe to run)
-- This ensures 'points' and 'streaks' exist for all profiles
INSERT INTO points (user_id) 
SELECT id FROM profiles 
WHERE id NOT IN (SELECT user_id FROM points)
ON CONFLICT DO NOTHING;

INSERT INTO streaks (user_id) 
SELECT id FROM profiles 
WHERE id NOT IN (SELECT user_id FROM streaks)
ON CONFLICT DO NOTHING;
