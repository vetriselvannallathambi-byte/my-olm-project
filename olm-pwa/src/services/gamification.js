// =====================================================
// GAMIFICATION SERVICE
// XP, Levels, Streaks, and Badges logic
// =====================================================

import { supabase } from './supabase';

// =====================================================
// LEVEL SYSTEM CONFIGURATION
// =====================================================

export const LEVEL_THRESHOLDS = [
    { level: 1, xp: 0, title: 'Novice Learner', color: '#94a3b8' },
    { level: 2, xp: 500, title: 'Curious Mind', color: '#22c55e' },
    { level: 3, xp: 1500, title: 'Dedicated Student', color: '#3b82f6' },
    { level: 4, xp: 3500, title: 'Knowledge Seeker', color: '#8b5cf6' },
    { level: 5, xp: 7000, title: 'Learning Champion', color: '#f59e0b' },
    { level: 6, xp: 12000, title: 'Wisdom Master', color: '#ef4444' },
    { level: 7, xp: 20000, title: 'Guru of Knowledge', color: '#ec4899' }
];

// =====================================================
// BADGE DEFINITIONS
// =====================================================

export const BADGE_DEFINITIONS = {
    flame_starter: {
        name: 'Flame Starter',
        icon: '🔥',
        description: 'Maintained a 3-day streak',
        color: '#f97316'
    },
    week_warrior: {
        name: 'Week Warrior',
        icon: '📚',
        description: 'Maintained a 7-day streak',
        color: '#3b82f6'
    },
    marathon_mind: {
        name: 'Marathon Mind',
        icon: '🏆',
        description: 'Maintained a 30-day streak',
        color: '#eab308'
    },
    speed_demon: {
        name: 'Speed Demon',
        icon: '⚡',
        description: 'Studied for 2 hours in one session',
        color: '#8b5cf6'
    },
    focus_master: {
        name: 'Focus Master',
        icon: '🎯',
        description: 'No distractions for 1 hour',
        color: '#22c55e'
    },
    early_bird: {
        name: 'Early Bird',
        icon: '🌅',
        description: 'Started learning before 8 AM',
        color: '#fb923c'
    },
    night_owl: {
        name: 'Night Owl',
        icon: '🦉',
        description: 'Studied after 10 PM',
        color: '#6366f1'
    },
    platform_explorer: {
        name: 'Platform Explorer',
        icon: '🌍',
        description: 'Used 5+ learning platforms',
        color: '#14b8a6'
    },
    first_steps: {
        name: 'First Steps',
        icon: '👣',
        description: 'Completed first learning session',
        color: '#64748b'
    },
    century_club: {
        name: 'Century Club',
        icon: '💯',
        description: 'Reached 100 hours of learning',
        color: '#dc2626'
    },
    level_5: {
        name: 'Level 5 Achiever',
        icon: '⭐',
        description: 'Reached Level 5',
        color: '#f59e0b'
    },
    level_10: {
        name: 'Level 10 Master',
        icon: '🌟',
        description: 'Reached Level 10',
        color: '#ec4899'
    }
};

// =====================================================
// XP CALCULATION
// =====================================================

/**
 * Calculate XP earned from a learning session
 */
export function calculateXP(durationSeconds, activityType, distractions, currentStreak) {
    // Base XP: 5 XP per minute
    let baseXP = Math.floor(durationSeconds / 60) * 5;

    // Activity type bonus
    if (activityType === 'quiz') {
        baseXP += 50;
    } else if (activityType === 'coding') {
        baseXP += 30;
    }

    // Multiplier calculation
    let multiplier = 1.0;

    // Streak bonus
    if (currentStreak >= 7) {
        multiplier += 0.5;
    } else if (currentStreak >= 3) {
        multiplier += 0.25;
    }

    // Focus bonus (no distractions for 30+ minutes)
    if (distractions === 0 && durationSeconds >= 1800) {
        multiplier += 0.25;
    }

    return Math.floor(baseXP * multiplier);
}

/**
 * Get level info from total XP
 */
export function getLevelInfo(totalXP) {
    let currentLevel = LEVEL_THRESHOLDS[0];
    let nextLevel = LEVEL_THRESHOLDS[1];

    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
        if (totalXP >= LEVEL_THRESHOLDS[i].xp) {
            currentLevel = LEVEL_THRESHOLDS[i];
            nextLevel = LEVEL_THRESHOLDS[i + 1] || null;
            break;
        }
    }

    const xpInCurrentLevel = totalXP - currentLevel.xp;
    const xpForNextLevel = nextLevel ? nextLevel.xp - currentLevel.xp : 0;
    const progress = nextLevel ? (xpInCurrentLevel / xpForNextLevel) * 100 : 100;

    return {
        level: currentLevel.level,
        title: currentLevel.title,
        color: currentLevel.color,
        xpInLevel: xpInCurrentLevel,
        xpNeeded: xpForNextLevel,
        progress: Math.min(progress, 100),
        nextLevel: nextLevel
    };
}

// =====================================================
// DATA FETCHING
// =====================================================

/**
 * Get user's gamification stats
 */
export async function getGamificationStats(userId) {
    let [pointsResult, streaksResult, badgesResult, insightsResult] = await Promise.all([
        supabase.from('points').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('streaks').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('badges').select('*').eq('user_id', userId).order('earned_at', { ascending: false }),
        supabase.from('ai_insights').select('*').eq('user_id', userId).eq('is_read', false).order('created_at', { ascending: false }).limit(5)
    ]);

    if (pointsResult.error && pointsResult.error.code !== 'PGRST116') throw pointsResult.error;
    if (streaksResult.error && streaksResult.error.code !== 'PGRST116') throw streaksResult.error;
    if (badgesResult.error) throw badgesResult.error;

    // Auto-create points record if it doesn't exist
    if (!pointsResult.data) {
        console.log('Points record missing, auto-creating...');
        const { data: newPoints, error: createError } = await supabase
            .from('points')
            .insert([{ user_id: userId, xp_total: 0, xp_today: 0, level: 1 }])
            .select()
            .single();

        if (!createError) {
            pointsResult = { data: newPoints };
        }
    }

    // Auto-create streaks record if it doesn't exist
    if (!streaksResult.data) {
        console.log('Streaks record missing, auto-creating...');
        const { data: newStreaks, error: createError } = await supabase
            .from('streaks')
            .insert([{ user_id: userId, current_streak: 0, longest_streak: 0 }])
            .select()
            .single();

        if (!createError) {
            streaksResult = { data: newStreaks };
        }
    }

    const points = pointsResult.data || { xp_total: 0, xp_today: 0, level: 1 };
    const streaks = streaksResult.data || { current_streak: 0, longest_streak: 0, last_active_date: null };
    const badges = badgesResult.data || [];
    const insights = insightsResult.data || [];

    return {
        xpTotal: points?.xp_total || 0,
        xpToday: points?.xp_today || 0,
        level: points?.level || 1,
        levelInfo: getLevelInfo(points?.xp_total || 0),
        currentStreak: streaks?.current_streak || 0,
        longestStreak: streaks?.longest_streak || 0,
        lastActiveDate: streaks?.last_active_date,
        badges: badges.map(b => ({
            ...BADGE_DEFINITIONS[b.badge_type],
            type: b.badge_type,
            earnedAt: b.earned_at
        })),
        unreadInsights: insights
    };
}

/**
 * Get recent activity (meaningful learning sessions only)
 */
export async function getRecentActivity(userId, limit = 50) {
    const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', userId)
        //.gte('duration_seconds', 30)  // Display all sessions for debugging
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

/**
 * Get daily summary for the past N days
 */
export async function getDailySummaries(userId, days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
        .from('daily_summaries')
        .select('*')
        .eq('user_id', userId)
        .gte('summary_date', startDate.toISOString().split('T')[0])
        .order('summary_date', { ascending: true });

    if (error) throw error;
    return data;
}

/**
 * Mark AI insight as read
 */
export async function markInsightRead(insightId) {
    const { error } = await supabase
        .from('ai_insights')
        .update({ is_read: true })
        .eq('id', insightId);

    if (error) throw error;
}

// =====================================================
// TEACHER/MANAGEMENT DATA
// =====================================================

/**
 * Get assigned students (for teachers)
 */
export async function getAssignedStudents(teacherId) {
    const { data, error } = await supabase
        .from('assignments')
        .select(`
      student_id,
      profiles!assignments_student_id_fkey (
        id, display_name, email, avatar_url
      ),
      points!inner (xp_total, level),
      streaks!inner (current_streak, longest_streak)
    `)
        .eq('teacher_id', teacherId);

    if (error) throw error;
    return data;
}

/**
 * Get institution-wide stats (for management)
 */
export async function getInstitutionStats(institutionId) {
    const { data, error } = await supabase
        .from('profiles')
        .select(`
      id,
      role,
      points (xp_total, level),
      streaks (current_streak)
    `)
        .eq('institution_id', institutionId);

    if (error) throw error;

    // Aggregate stats
    const students = data.filter(p => p.role === 'student');
    const totalXP = students.reduce((sum, s) => sum + (s.points?.xp_total || 0), 0);
    const avgStreak = students.reduce((sum, s) => sum + (s.streaks?.current_streak || 0), 0) / students.length;

    return {
        totalStudents: students.length,
        totalXP,
        averageStreak: Math.round(avgStreak * 10) / 10,
        activeToday: students.filter(s => s.streaks?.current_streak > 0).length
    };
}

// =====================================================
// TEACHER-STUDENT ASSIGNMENT FUNCTIONS
// =====================================================

/**
 * Get all students (for teacher to assign)
 */
export async function getAllStudents() {
    const { data, error } = await supabase
        .from('profiles')
        .select(`
            id,
            display_name,
            email,
            avatar_url,
            created_at
        `)
        .eq('role', 'student')
        .order('display_name', { ascending: true });

    if (error) throw error;
    return data || [];
}

/**
 * Assign a student to a teacher
 */
export async function assignStudent(teacherId, studentId) {
    const { data, error } = await supabase
        .from('assignments')
        .insert([{
            teacher_id: teacherId,
            student_id: studentId
        }])
        .select();

    if (error) {
        if (error.code === '23505') {
            throw new Error('This student is already assigned to you');
        }
        throw error;
    }
    return data[0];
}

/**
 * Remove a student assignment
 */
export async function removeAssignment(teacherId, studentId) {
    const { error } = await supabase
        .from('assignments')
        .delete()
        .eq('teacher_id', teacherId)
        .eq('student_id', studentId);

    if (error) throw error;
}

/**
 * Get assigned students with full details (improved version)
 */
export async function getAssignedStudentsWithDetails(teacherId) {
    // First get the assignments
    const { data: assignments, error: assignError } = await supabase
        .from('assignments')
        .select('student_id, created_at')
        .eq('teacher_id', teacherId);

    if (assignError) throw assignError;
    if (!assignments || assignments.length === 0) return [];

    // Get student IDs
    const studentIds = assignments.map(a => a.student_id);

    // Get profiles for these students
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, display_name, email, avatar_url')
        .in('id', studentIds);

    if (profileError) throw profileError;

    // Get points for these students
    const { data: points, error: pointsError } = await supabase
        .from('points')
        .select('user_id, xp_total, xp_today, level')
        .in('user_id', studentIds);

    if (pointsError) throw pointsError;

    // Get streaks for these students  
    const { data: streaks, error: streaksError } = await supabase
        .from('streaks')
        .select('user_id, current_streak, longest_streak, last_active_date')
        .in('user_id', studentIds);

    if (streaksError) throw streaksError;

    // Combine all data
    return assignments.map(assignment => {
        const profile = profiles?.find(p => p.id === assignment.student_id) || {};
        const point = points?.find(p => p.user_id === assignment.student_id) || {};
        const streak = streaks?.find(s => s.user_id === assignment.student_id) || {};

        return {
            student_id: assignment.student_id,
            assigned_at: assignment.created_at,
            profile: {
                display_name: profile.display_name || 'Unknown',
                email: profile.email || '',
                avatar_url: profile.avatar_url
            },
            points: {
                xp_total: point.xp_total || 0,
                xp_today: point.xp_today || 0,
                level: point.level || 1
            },
            streaks: {
                current_streak: streak.current_streak || 0,
                longest_streak: streak.longest_streak || 0,
                last_active_date: streak.last_active_date
            }
        };
    });
}

/**
 * Subscribe to real-time updates for teacher's students
 */
export function subscribeToStudentUpdates(teacherId, callback) {
    const channel = supabase
        .channel(`teacher_${teacherId}_students`)
        .on('postgres_changes',
            { event: '*', schema: 'public', table: 'assignments', filter: `teacher_id=eq.${teacherId}` },
            () => callback()
        )
        .on('postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'points' },
            () => callback()
        )
        .on('postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'streaks' },
            () => callback()
        )
        .subscribe();

    return () => supabase.removeChannel(channel);
}

export default {
    LEVEL_THRESHOLDS,
    BADGE_DEFINITIONS,
    calculateXP,
    getLevelInfo,
    getGamificationStats,
    getRecentActivity,
    getDailySummaries,
    markInsightRead,
    getAssignedStudents,
    getAssignedStudentsWithDetails,
    getInstitutionStats,
    getAllStudents,
    assignStudent,
    removeAssignment,
    subscribeToStudentUpdates
};
