// =====================================================
// NOTIFICATION SERVICE
// Real-time notifications for students
// =====================================================

import { supabase } from './supabase';

// =====================================================
// FETCH NOTIFICATIONS
// =====================================================

export async function getNotifications(userId, limit = 20) {
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

export async function getUnreadNotifications(userId) {
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .eq('is_read', false)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
}

export async function getUnreadCount(userId) {
    const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

    if (error) throw error;
    return count || 0;
}

// =====================================================
// MARK AS READ
// =====================================================

export async function markNotificationRead(notificationId) {
    const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

    if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
    const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);

    if (error) throw error;
}

// =====================================================
// TEACHER MESSAGES
// =====================================================

export async function getTeacherMessages(studentId, limit = 20) {
    const { data, error } = await supabase
        .from('teacher_messages')
        .select(`
            *,
            teacher:teacher_id (
                display_name,
                email
            )
        `)
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

export async function markMessageRead(messageId) {
    const { error } = await supabase
        .from('teacher_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('id', messageId);

    if (error) throw error;
}

// =====================================================
// STUDENT GOALS
// =====================================================

export async function getActiveGoals(studentId) {
    const { data, error } = await supabase
        .from('student_goals')
        .select(`
            *,
            teacher:teacher_id (
                display_name
            )
        `)
        .eq('student_id', studentId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
}

export async function completeGoal(goalId) {
    const { error } = await supabase
        .from('student_goals')
        .update({
            status: 'completed',
            completed_at: new Date().toISOString()
        })
        .eq('id', goalId);

    if (error) throw error;
}

// =====================================================
// REAL-TIME SUBSCRIPTIONS
// =====================================================

export function subscribeToNotifications(userId, callback) {
    return supabase
        .channel(`notifications:${userId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

export function subscribeToMessages(studentId, callback) {
    return supabase
        .channel(`messages:${studentId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'teacher_messages',
                filter: `student_id=eq.${studentId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

export function subscribeToGoals(studentId, callback) {
    return supabase
        .channel(`goals:${studentId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'student_goals',
                filter: `student_id=eq.${studentId}`
            },
            (payload) => {
                callback(payload);
            }
        )
        .subscribe();
}

export default {
    getNotifications,
    getUnreadNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    getTeacherMessages,
    markMessageRead,
    getActiveGoals,
    completeGoal,
    subscribeToNotifications,
    subscribeToMessages,
    subscribeToGoals
};
