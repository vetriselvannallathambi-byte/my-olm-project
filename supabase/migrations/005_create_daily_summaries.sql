-- =====================================================
-- CREATE DAILY SUMMARIES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS daily_summaries (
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

CREATE INDEX IF NOT EXISTS idx_daily_user ON daily_summaries(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_date ON daily_summaries(summary_date DESC);

-- Enable RLS
ALTER TABLE daily_summaries ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own daily summaries" 
ON daily_summaries FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily summaries" 
ON daily_summaries FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON daily_summaries TO authenticated;
