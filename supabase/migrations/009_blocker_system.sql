-- =====================================================
-- OLM BLOCKER SYSTEM - Database Schema
-- =====================================================

-- 1. BLOCKED SITES (Denylist)
CREATE TABLE IF NOT EXISTS public.blocked_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_pattern TEXT NOT NULL, 
    category TEXT NOT NULL, 
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(url_pattern)
);

-- 2. ALLOWED SITES (Allowlist)
CREATE TABLE IF NOT EXISTS public.allowed_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_pattern TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(url_pattern)
);

-- 3. EXCEPTION LOGS
CREATE TABLE IF NOT EXISTS public.blocked_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
    url TEXT NOT NULL,
    blocked_pattern TEXT,
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.blocked_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allowed_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_access_logs ENABLE ROW LEVEL SECURITY;

-- POLICIES

-- Everyone can read blocked/allowed sites (extension needs access)
CREATE POLICY "Everyone can read blocked sites" ON public.blocked_sites FOR SELECT USING (true);
CREATE POLICY "Everyone can read allowed sites" ON public.allowed_sites FOR SELECT USING (true);

-- Only Teachers/Admin can manage
CREATE POLICY "Teachers/Admin manage blocked sites" ON public.blocked_sites
    FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

CREATE POLICY "Teachers/Admin manage allowed sites" ON public.allowed_sites
    FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- Logging policies
CREATE POLICY "Students log blocked access" ON public.blocked_access_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Teachers/Admin view logs" ON public.blocked_access_logs
    FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'management')));

-- SEED DATA
INSERT INTO public.blocked_sites (url_pattern, category, description) VALUES
('facebook.com', 'social', 'Social Media'),
('instagram.com', 'social', 'Social Media'),
('twitter.com', 'social', 'Social Media'),
('tiktok.com', 'social', 'Social Media'),
('youtube.com', 'entertainment', 'Video Entertainment'),
('netflix.com', 'entertainment', 'Streaming'),
('roblox.com', 'gaming', 'Gaming'),
('reddit.com', 'social', 'Social Forums')
ON CONFLICT (url_pattern) DO NOTHING;

INSERT INTO public.allowed_sites (url_pattern, category, description) VALUES
('coursera.org', 'education', 'Online Courses'),
('khanacademy.org', 'education', 'K-12 Education'),
('nptel.ac.in', 'education', 'Higher Education'),
('stackoverflow.com', 'reference', 'Programming Q&A'),
('github.com', 'development', 'Code Hosting'),
('wikipedia.org', 'reference', 'Encyclopedia')
ON CONFLICT (url_pattern) DO NOTHING;

SELECT 'SUCCESS: Blocker system tables created!' as status;
