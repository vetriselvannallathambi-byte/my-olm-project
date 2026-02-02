// =====================================================
// USE GAMIFICATION HOOK
// Custom hook for gamification state and realtime updates
// =====================================================

import { useState, useEffect, useCallback } from 'react';
import {
    getGamificationStats,
    getRecentActivity,
    getDailySummaries,
    markInsightRead,
    getLevelInfo
} from '../services/gamification';
import {
    supabase,
    subscribeToPoints,
    subscribeToStreaks,
    subscribeToBadges,
    subscribeToInsights
} from '../services/supabase';

export function useGamification(userId) {
    const [stats, setStats] = useState(null);
    const [activities, setActivities] = useState([]);
    const [dailySummaries, setDailySummaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('disconnected');

    // Debug logging
    useEffect(() => {
        console.log('[Gamification] Hook initialized for user:', userId);
    }, [userId]);

    // Load initial data
    const loadData = useCallback(async () => {
        if (!userId) return;

        setLoading(true);
        try {
            const [statsData, activitiesData, summariesData] = await Promise.all([
                getGamificationStats(userId),
                getRecentActivity(userId, 10),
                getDailySummaries(userId, 7)
            ]);

            setStats(statsData);
            setActivities(activitiesData);
            setDailySummaries(summariesData);
        } catch (err) {
            console.error('Error loading gamification data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    // Initial load
    useEffect(() => {
        loadData();
    }, [loadData]);

    // Subscribe to realtime updates
    useEffect(() => {
        if (!userId) return;

        if (!userId) return;

        console.log('[Gamification] Setting up Realtime subscriptions...');
        setConnectionStatus('connecting');

        // Subscribe to points updates
        const pointsChannel = subscribeToPoints(userId, (newPoints) => {
            console.log('[Gamification] Points update received:', newPoints);
            setStats(prev => prev ? ({
                ...prev,
                xpTotal: newPoints.xp_total,
                xpToday: newPoints.xp_today,
                level: newPoints.level,
                levelInfo: getLevelInfo(newPoints.xp_total)
            }) : prev);
        });

        // Subscribe to streak updates
        const streaksChannel = subscribeToStreaks(userId, (newStreaks) => {
            setStats(prev => prev ? ({
                ...prev,
                currentStreak: newStreaks.current_streak,
                longestStreak: newStreaks.longest_streak,
                lastActiveDate: newStreaks.last_active_date
            }) : prev);
        });

        // Subscribe to new badges
        const badgesChannel = subscribeToBadges(userId, (newBadge) => {
            setStats(prev => prev ? ({
                ...prev,
                badges: [newBadge, ...(prev.badges || [])]
            }) : prev);
        });

        // Subscribe to AI insights
        const insightsChannel = subscribeToInsights(userId, (newInsight) => {
            setStats(prev => prev ? ({
                ...prev,
                unreadInsights: [newInsight, ...(prev.unreadInsights || [])]
            }) : prev);
        });

        // Subscribe to activity_logs for real-time activity updates
        const activityChannel = supabase
            .channel(`activity_logs:${userId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'activity_logs',
                    filter: `user_id=eq.${userId}`
                },
                (payload) => {
                    console.log('[Gamification] New Activity:', payload.new);
                    if (payload.new) {
                        setActivities(prev => [payload.new, ...prev].slice(0, 50));
                    }
                }
            )
            .subscribe();

        // Also poll every 30 seconds to catch any missed updates
        const refreshInterval = setInterval(() => {
            loadData();
        }, 30000);

        // Cleanup subscriptions
        return () => {
            pointsChannel.unsubscribe();
            streaksChannel.unsubscribe();
            badgesChannel.unsubscribe();
            insightsChannel.unsubscribe();
            activityChannel.unsubscribe();
            clearInterval(refreshInterval);
        };
    }, [userId, loadData]);

    // Mark insight as read
    const dismissInsight = async (insightId) => {
        try {
            await markInsightRead(insightId);
            setStats(prev => prev ? ({
                ...prev,
                unreadInsights: (prev.unreadInsights || []).filter(i => i.id !== insightId)
            }) : prev);
        } catch (err) {
            console.error('Error dismissing insight:', err);
        }
    };

    // Refresh data
    const refresh = useCallback(() => {
        loadData();
    }, [loadData]);

    return {
        stats,
        activities,
        dailySummaries,
        loading,
        error,
        refresh,
        refresh,
        dismissInsight,
        connectionStatus
    };
}

// =====================================================
// USE REALTIME HOOK
// Generic hook for Supabase realtime subscriptions
// =====================================================

export function useRealtime(table, filter, callback) {
    useEffect(() => {
        const channel = supabase
            .channel(`${table}-changes`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: table,
                    filter: filter
                },
                (payload) => {
                    callback(payload);
                }
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
    }, [table, filter, callback]);
}

export default useGamification;
