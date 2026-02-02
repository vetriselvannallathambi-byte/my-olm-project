// =====================================================
// ACTIVITY VIEW COMPONENT
// Shows full history of learning activity with date grouping
// =====================================================

import React, { useState, useMemo } from 'react';
import '../../../styles/dashboard.css';
import { useAuth } from '../../auth/AuthProvider';
import { syncActivity } from '../../../services/supabase';

function ActivityView({ activities, onRefresh }) {
    const { user } = useAuth();
    const [refreshing, setRefreshing] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const handleRefresh = async () => {
        setRefreshing(true);
        if (onRefresh) await onRefresh();
        setTimeout(() => setRefreshing(false), 500);
    };

    // Test function to manually add sample activity
    const handleTestSync = async () => {
        if (!user?.id) {
            alert('Please login first');
            return;
        }

        setSyncing(true);
        try {
            const result = await syncActivity(
                user.id,
                'test_sync',
                300, // 5 minutes
                window.location.href,
                'Test Learning Session'
            );
            console.log('✅ Test sync successful:', result);
            alert('✅ Activity synced! Click Refresh to see it.');
            if (onRefresh) await onRefresh();
        } catch (err) {
            console.error('❌ Sync failed:', err);
            alert('❌ Sync failed: ' + err.message);
        } finally {
            setSyncing(false);
        }
    };

    // Group activities by date
    const groupedActivities = useMemo(() => {
        if (!activities?.length) return {};

        const groups = {};
        activities.forEach(activity => {
            const date = new Date(activity.created_at);
            const dateKey = date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            if (!groups[dateKey]) {
                groups[dateKey] = {
                    activities: [],
                    totalDuration: 0,
                    totalXP: 0
                };
            }
            groups[dateKey].activities.push(activity);
            groups[dateKey].totalDuration += activity.duration_seconds || 0;
            groups[dateKey].totalXP += Math.floor((activity.duration_seconds || 0) / 60) * 5;
        });

        return groups;
    }, [activities]);

    // Calculate total stats
    const totalStats = useMemo(() => {
        if (!activities?.length) return { sessions: 0, duration: 0, xp: 0 };

        return {
            sessions: activities.length,
            duration: activities.reduce((sum, a) => sum + (a.duration_seconds || 0), 0),
            xp: activities.reduce((sum, a) => sum + Math.floor((a.duration_seconds || 0) / 60) * 5, 0)
        };
    }, [activities]);

    return (
        <div className="view-container animate-fade-in">
            <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2>📚 Learning History</h2>
                    <p className="text-secondary">Your complete learning activity log</p>
                </div>
                <button
                    className="btn btn-outline"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <span style={{ display: 'inline-block', animation: refreshing ? 'spin 1s linear infinite' : 'none' }}>🔄</span>
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>
            </div>

            {/* Stats Summary */}
            {activities?.length > 0 && (
                <div className="stats-summary" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 'var(--space-4)',
                    marginBottom: 'var(--space-6)'
                }}>
                    <div className="stat-card">
                        <div className="stat-icon">📖</div>
                        <div className="stat-value">{totalStats.sessions}</div>
                        <div className="stat-label">Sessions</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">⏱️</div>
                        <div className="stat-value">{formatDuration(totalStats.duration)}</div>
                        <div className="stat-label">Total Time</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">⚡</div>
                        <div className="stat-value">{totalStats.xp.toLocaleString()}</div>
                        <div className="stat-label">XP Earned</div>
                    </div>
                </div>
            )}

            {/* Activity Timeline */}
            <div className="card">
                <div className="activity-timeline">
                    {activities?.length > 0 ? (
                        Object.entries(groupedActivities).map(([dateKey, group]) => (
                            <div key={dateKey} className="date-group">
                                <div className="date-header">
                                    <span className="date-title">{dateKey}</span>
                                    <span className="date-stats">
                                        {formatDuration(group.totalDuration)} • {group.totalXP} XP
                                    </span>
                                </div>
                                {group.activities.map((activity) => (
                                    <div key={activity.id} className="activity-item">
                                        <div className={`activity-icon ${activity.platform}`}>
                                            {getPlatformIcon(activity.platform)}
                                        </div>
                                        <div className="activity-content">
                                            <div className="activity-title">
                                                {activity.page_title || formatPlatformName(activity.platform) || 'Learning Session'}
                                            </div>
                                            <div className="activity-meta">
                                                <span className="activity-time-badge">
                                                    🕐 {new Date(activity.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                                <span className="activity-duration">
                                                    ⏱️ {formatDuration(activity.duration_seconds)}
                                                </span>
                                                <span className="activity-platform-badge">
                                                    {formatPlatformName(activity.platform)}
                                                </span>
                                            </div>
                                            {activity.url && activity.url !== 'unknown' && (
                                                <div className="activity-url" style={{
                                                    fontSize: '0.75rem',
                                                    color: 'var(--color-text-secondary)',
                                                    marginTop: '4px',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap'
                                                }}>
                                                    🔗 {activity.url}
                                                </div>
                                            )}
                                        </div>
                                        <div className="activity-xp">
                                            +{Math.floor((activity.duration_seconds || 0) / 60) * 5} XP
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))
                    ) : (
                        <div className="empty-state">
                            <div className="empty-icon">📖</div>
                            <h3>No activity yet</h3>
                            <p style={{ marginBottom: 'var(--space-4)' }}>
                                Start a focus session and browse educational sites to track your learning!
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', alignItems: 'center' }}>
                                <button
                                    className="btn btn-primary"
                                    onClick={handleTestSync}
                                    disabled={syncing}
                                >
                                    {syncing ? '⏳ Syncing...' : '🧪 Test Database Sync'}
                                </button>
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => alert("To install the OLM Extension:\n\n1. Open chrome://extensions in your browser\n2. Enable 'Developer mode' (top right)\n3. Click 'Load unpacked'\n4. Select the 'olm-extension' folder in this project")}
                                >
                                    📦 How to Install Extension
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .view-container {
                    padding: var(--space-6);
                    max-width: 1000px;
                    margin: 0 auto;
                }
                .view-header {
                    margin-bottom: var(--space-6);
                }
                .text-secondary {
                    color: var(--color-text-secondary);
                }
                
                .stats-summary .stat-card {
                    background: var(--color-bg-secondary);
                    border: 1px solid var(--color-border);
                    border-radius: var(--radius-lg);
                    padding: var(--space-4);
                    text-align: center;
                }
                .stat-card .stat-icon {
                    font-size: 1.5rem;
                    margin-bottom: var(--space-2);
                }
                .stat-card .stat-value {
                    font-size: 1.5rem;
                    font-weight: 700;
                    color: var(--color-primary);
                }
                .stat-card .stat-label {
                    font-size: 0.85rem;
                    color: var(--color-text-secondary);
                }
                
                .date-group {
                    margin-bottom: var(--space-6);
                }
                .date-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: var(--space-3) 0;
                    border-bottom: 2px solid var(--color-primary);
                    margin-bottom: var(--space-4);
                }
                .date-title {
                    font-weight: 600;
                    font-size: 1.1rem;
                    color: var(--color-text);
                }
                .date-stats {
                    font-size: 0.85rem;
                    color: var(--color-text-secondary);
                }
                
                .activity-item {
                    display: flex;
                    align-items: flex-start;
                    gap: var(--space-4);
                    padding: var(--space-4);
                    background: var(--color-bg-tertiary);
                    border-radius: var(--radius-lg);
                    margin-bottom: var(--space-3);
                    transition: all 0.2s ease;
                }
                .activity-item:hover {
                    background: var(--color-bg-secondary);
                    transform: translateX(4px);
                }
                
                .activity-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: var(--radius-lg);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.5rem;
                    background: linear-gradient(135deg, var(--color-primary), var(--color-secondary, var(--color-primary)));
                    flex-shrink: 0;
                }
                
                .activity-content {
                    flex: 1;
                    min-width: 0;
                }
                .activity-title {
                    font-weight: 600;
                    margin-bottom: var(--space-1);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .activity-meta {
                    display: flex;
                    gap: var(--space-3);
                    flex-wrap: wrap;
                    font-size: 0.85rem;
                }
                .activity-time-badge,
                .activity-duration,
                .activity-platform-badge {
                    background: var(--color-bg-secondary);
                    padding: 2px 8px;
                    border-radius: var(--radius-full);
                    color: var(--color-text-secondary);
                }
                .activity-platform-badge {
                    background: rgba(99, 102, 241, 0.2);
                    color: var(--color-primary);
                }
                
                .activity-xp {
                    font-weight: 700;
                    font-size: 1.1rem;
                    color: #22c55e;
                    white-space: nowrap;
                }
                
                .empty-state {
                    text-align: center;
                    padding: var(--space-8);
                    color: var(--color-text-secondary);
                }
                .empty-state .empty-icon {
                    font-size: 3rem;
                    margin-bottom: var(--space-4);
                }
            `}</style>
        </div>
    );
}

// Helpers
function getPlatformIcon(platform) {
    const icons = {
        youtube: '▶️',
        udemy: '🎓',
        coursera: '📘',
        khan_academy: '🧠',
        khanacademy: '🧠',
        google_docs: '📄',
        linkedin_learning: '💼',
        linkedin: '💼',
        nptel: '🎓',
        swayam: '📚',
        unacademy: '📖',
        byjus: '📱',
        vedantu: '🎬',
        leetcode: '💻',
        hackerrank: '👨‍💻',
        github: '🐙',
        stackoverflow: '📋',
        wikipedia: '📖',
        freecodecamp: '🔥',
        codecademy: '💻',
        test_sync: '🧪',
        study_session: '📚',
        other: '📚'
    };
    return icons[platform?.toLowerCase()] || icons.other;
}

function formatPlatformName(platform) {
    if (!platform) return 'Learning';

    const names = {
        youtube: 'YouTube',
        coursera: 'Coursera',
        udemy: 'Udemy',
        leetcode: 'LeetCode',
        hackerrank: 'HackerRank',
        khanacademy: 'Khan Academy',
        khan_academy: 'Khan Academy',
        codecademy: 'Codecademy',
        freecodecamp: 'freeCodeCamp',
        nptel: 'NPTEL',
        swayam: 'SWAYAM',
        unacademy: 'Unacademy',
        byjus: "BYJU'S",
        vedantu: 'Vedantu',
        stackoverflow: 'Stack Overflow',
        github: 'GitHub',
        wikipedia: 'Wikipedia',
        linkedin: 'LinkedIn Learning',
        test_sync: 'Test Session',
        study_session: 'Study Session'
    };

    return names[platform?.toLowerCase()] || platform.charAt(0).toUpperCase() + platform.slice(1);
}

function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return '0m';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
}

export default ActivityView;
