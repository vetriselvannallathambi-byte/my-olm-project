// =====================================================
// REAL-TIME ACTIVITY SERVICE
// Live updates for student activity tracking
// =====================================================

import { supabase } from './supabase';

// =====================================================
// ACTIVITY LOGGING
// =====================================================

/**
 * Log a learning activity (called from extension via API)
 */
export async function logActivity(userId, activity) {
    const { platform, duration, xp, url, title, sessionId } = activity;

    // Verify user is a student
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

    if (profile?.role !== 'student') {
        throw new Error('Only students can log activity');
    }

    // Insert activity log
    const { data, error } = await supabase
        .from('activity_logs')
        .insert({
            user_id: userId,
            session_id: sessionId,
            platform,
            url,
            title,
            duration_seconds: duration,
            xp_earned: xp
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

// =====================================================
// SESSION MANAGEMENT
// =====================================================

/**
 * Start a new learning session
 */
export async function startSession(userId) {
    // End any active sessions first
    await supabase
        .from('sessions')
        .update({ is_active: false, ended_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('is_active', true);

    // Create new session
    const { data, error } = await supabase
        .from('sessions')
        .insert({
            user_id: userId,
            is_active: true
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * End a learning session
 */
export async function endSession(sessionId, totalDuration, totalXP) {
    const { data, error } = await supabase
        .from('sessions')
        .update({
            is_active: false,
            ended_at: new Date().toISOString(),
            total_duration: totalDuration,
            total_xp: totalXP
        })
        .eq('id', sessionId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * Get active session for user
 */
export async function getActiveSession(userId) {
    const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('started_at', { ascending: false })
        .limit(1)
        .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
}

// =====================================================
// REAL-TIME SUBSCRIPTIONS
// =====================================================

/**
 * Subscribe to live activity updates for a student
 * Used by Student Dashboard to show real-time progress
 */
export function subscribeToLiveActivity(userId, onUpdate) {
    const channel = supabase
        .channel(`student_${userId}_activity`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'activity_logs',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                onUpdate({
                    type: 'ACTIVITY',
                    data: payload.new
                });
            }
        )
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'points',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                onUpdate({
                    type: 'POINTS',
                    data: payload.new
                });
            }
        )
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'streaks',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                onUpdate({
                    type: 'STREAK',
                    data: payload.new
                });
            }
        )
        .subscribe();

    // Return unsubscribe function
    return () => {
        supabase.removeChannel(channel);
    };
}

/**
 * Subscribe to updates for teacher's assigned students
 * Used by Teacher Dashboard for real-time monitoring
 */
export function subscribeToStudentActivity(teacherId, onUpdate) {
    // First get the list of assigned student IDs
    const fetchAndSubscribe = async () => {
        const { data: assignments } = await supabase
            .from('assignments')
            .select('student_id')
            .eq('teacher_id', teacherId);

        if (!assignments || assignments.length === 0) {
            return () => { }; // No students to track
        }

        const studentIds = assignments.map(a => a.student_id);

        // Subscribe to activity for all assigned students
        const channel = supabase
            .channel(`teacher_${teacherId}_students`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'activity_logs'
                },
                (payload) => {
                    if (studentIds.includes(payload.new.user_id)) {
                        onUpdate({
                            type: 'STUDENT_ACTIVITY',
                            studentId: payload.new.user_id,
                            data: payload.new
                        });
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'points'
                },
                (payload) => {
                    if (studentIds.includes(payload.new.user_id)) {
                        onUpdate({
                            type: 'STUDENT_POINTS',
                            studentId: payload.new.user_id,
                            data: payload.new
                        });
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'assignments',
                    filter: `teacher_id=eq.${teacherId}`
                },
                (payload) => {
                    onUpdate({
                        type: 'ASSIGNMENT_CHANGE',
                        event: payload.eventType,
                        data: payload.new || payload.old
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    let unsubscribe = () => { };
    fetchAndSubscribe().then(unsub => {
        unsubscribe = unsub;
    });

    return () => unsubscribe();
}

// =====================================================
// LIVE STATS FETCHING
// =====================================================

/**
 * Get live stats for Student Dashboard
 */
export async function getLiveStats(userId) {
    const [pointsResult, streakResult, todayResult] = await Promise.all([
        supabase
            .from('points')
            .select('*')
            .eq('user_id', userId)
            .single(),
        supabase
            .from('streaks')
            .select('*')
            .eq('user_id', userId)
            .single(),
        supabase
            .from('activity_logs')
            .select('duration_seconds, xp_earned, platform')
            .eq('user_id', userId)
            .gte('created_at', new Date().toISOString().split('T')[0])
    ]);

    const points = pointsResult.data || { xp_total: 0, xp_today: 0, level: 1 };
    const streak = streakResult.data || { current_streak: 0, longest_streak: 0 };
    const todayActivities = todayResult.data || [];

    // Calculate today's stats
    const todayMinutes = Math.round(
        todayActivities.reduce((sum, a) => sum + (a.duration_seconds || 0), 0) / 60
    );
    const todayXP = todayActivities.reduce((sum, a) => sum + (a.xp_earned || 0), 0);

    // Get platform breakdown
    const platformBreakdown = todayActivities.reduce((acc, a) => {
        if (a.platform) {
            acc[a.platform] = (acc[a.platform] || 0) + (a.duration_seconds || 0);
        }
        return acc;
    }, {});

    return {
        xp_total: points.xp_total,
        xp_today: todayXP || points.xp_today,
        level: points.level,
        current_streak: streak.current_streak,
        longest_streak: streak.longest_streak,
        today_minutes: todayMinutes,
        platform_breakdown: platformBreakdown
    };
}

/**
 * Get recent activity feed
 */
export async function getActivityFeed(userId, limit = 20) {
    const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

/**
 * Get session history
 */
export async function getSessionHistory(userId, limit = 10) {
    const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

export default {
    logActivity,
    startSession,
    endSession,
    getActiveSession,
    subscribeToLiveActivity,
    subscribeToStudentActivity,
    getLiveStats,
    getActivityFeed,
    getSessionHistory
};
