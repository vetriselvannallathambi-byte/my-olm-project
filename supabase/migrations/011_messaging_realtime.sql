-- =====================================================
-- MESSAGING SYSTEM WITH REAL-TIME NOTIFICATIONS
-- =====================================================

-- Enable realtime for teacher_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_goals;

-- Add notification preferences to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS push_notifications BOOLEAN DEFAULT true;

-- Create notifications table for real-time alerts
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('message', 'celebration', 'goal', 'achievement', 'streak', 'level_up', 'reminder')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read) WHERE is_read = false;

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Function to create notification when teacher sends message
CREATE OR REPLACE FUNCTION notify_student_on_message()
RETURNS TRIGGER AS $$
BEGIN
    -- Create notification for the student
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
        NEW.student_id,
        CASE NEW.type
            WHEN 'celebration' THEN 'celebration'
            WHEN 'goal' THEN 'goal'
            ELSE 'message'
        END,
        CASE NEW.type
            WHEN 'celebration' THEN '🎉 Congratulations!'
            WHEN 'goal' THEN '🎯 New Goals Set'
            ELSE '📧 New Message from Teacher'
        END,
        NEW.message,
        jsonb_build_object('message_id', NEW.id, 'teacher_id', NEW.teacher_id)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to send notifications
DROP TRIGGER IF EXISTS on_teacher_message ON public.teacher_messages;
CREATE TRIGGER on_teacher_message
    AFTER INSERT ON public.teacher_messages
    FOR EACH ROW
    EXECUTE FUNCTION notify_student_on_message();

-- Function to create notification for goal assignments
CREATE OR REPLACE FUNCTION notify_student_on_goals()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
        NEW.student_id,
        'goal',
        '🎯 New Learning Goals',
        'Your teacher has set new goals for you!',
        jsonb_build_object('goal_id', NEW.id, 'teacher_id', NEW.teacher_id, 'goals', NEW.goals)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_student_goals ON public.student_goals;
CREATE TRIGGER on_student_goals
    AFTER INSERT ON public.student_goals
    FOR EACH ROW
    EXECUTE FUNCTION notify_student_on_goals();

-- Grant permissions
GRANT ALL ON public.notifications TO authenticated;

SELECT 'SUCCESS: Messaging and notification system created!' as status;
