-- =====================================================
-- FINAL REPAIR SCRIPT
-- Run this to fix "Duplicate Key" and "RLS" errors once and for all
-- =====================================================

-- 1. Reset Policies for Profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can view own profile" 
ON profiles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
ON profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- 2. Reset Policies for Points
DROP POLICY IF EXISTS "Users can view own points" ON points;
DROP POLICY IF EXISTS "Users can insert own points" ON points;

CREATE POLICY "Users can view own points" 
ON points FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own points" 
ON points FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 3. Reset Policies for Streaks
DROP POLICY IF EXISTS "Users can view own streaks" ON streaks;
DROP POLICY IF EXISTS "Users can insert own streaks" ON streaks;

CREATE POLICY "Users can view own streaks" 
ON streaks FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own streaks" 
ON streaks FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 4. Ensure RLS is enabled
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE points ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;

-- 5. Grant permissions to authenticated users (just in case)
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON points TO authenticated;
GRANT ALL ON streaks TO authenticated;
