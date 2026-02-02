// =====================================================
// STUDENT DASHBOARD COMPONENT
// Main dashboard for students with gamification
// =====================================================

import { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useGamification } from '../../hooks/useGamification';
import XPBar from '../gamification/XPBar';
import StreakCounter from '../gamification/StreakCounter';
import ActivityHeatmap from '../gamification/ActivityHeatmap';
import BadgeDisplay from '../gamification/BadgeDisplay';
import LevelProgress from '../gamification/LevelProgress';
import StudySessionCard from '../gamification/StudySessionCard';
import ActivityView from './views/ActivityView';
import AchievementsView from './views/AchievementsView';
import SettingsView from './views/SettingsView';
import LearningPlatformsModal from '../LearningPlatformsModal';
import MotivationalQuote from '../MotivationalQuote';
import MessageCenter from '../MessageCenter';
import { getUnreadCount, subscribeToNotifications } from '../../services/notificationService';
import '../../styles/dashboard.css';
import '../../styles/gamification.css';

function StudentDashboard() {
    const { user, profile, signOut } = useAuth();
    const { stats, activities, dailySummaries, loading, error, dismissInsight, refresh } = useGamification(user?.id);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [showPlatformsModal, setShowPlatformsModal] = useState(false);
    const [showMessageCenter, setShowMessageCenter] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Load unread notification count
    useEffect(() => {
        if (!user?.id) return;

        // Initial load
        getUnreadCount(user.id).then(setUnreadCount).catch(console.error);

        // Subscribe to real-time updates
        const channel = subscribeToNotifications(user.id, () => {
            setUnreadCount(prev => prev + 1);
        });

        return () => channel.unsubscribe();
    }, [user?.id]);

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="spinner"></div>
                <p>Loading your stats...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-error">
                <p>Error loading dashboard: {error}</p>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>
                    Retry
                </button>
            </div>
        );
    }

    const greeting = getGreeting();
    const firstName = profile?.display_name?.split(' ')[0] || 'Learner';

    // Render content based on active tab
    const renderContent = () => {
        switch (activeTab) {
            case 'activity':
                return <ActivityView activities={activities} onRefresh={refresh} />;
            case 'achievements':
                return <AchievementsView stats={stats} />;
            case 'settings':
                return <SettingsView />;
            case 'dashboard':
            default:
                return renderDashboardGeneric();
        }
    };

    // Original dashboard content extracted to helper function
    const renderDashboardGeneric = () => (
        <div className="student-dashboard">
            {/* Main Column */}
            <div className="student-main">
                {/* Daily Motivational Quote */}
                <div className="animate-fade-in" style={{ marginBottom: 'var(--space-6)' }}>
                    <MotivationalQuote />
                </div>

                {/* Level Card */}
                <div className="level-card animate-fade-in">
                    <div className="level-card-content">
                        <LevelProgress
                            level={stats?.level || 1}
                            levelInfo={stats?.levelInfo}
                            xpTotal={stats?.xpTotal || 0}
                        />
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="quick-stats">
                    <div className="quick-stat animate-slide-up" style={{ animationDelay: '0.1s' }}>
                        <div className="quick-stat-icon">⚡</div>
                        <div className="quick-stat-value">{stats?.xpToday || 0}</div>
                        <div className="quick-stat-label">XP Today</div>
                    </div>
                    <div className="quick-stat animate-slide-up" style={{ animationDelay: '0.2s' }}>
                        <div className="quick-stat-icon">🎯</div>
                        <div className="quick-stat-value">{stats?.xpTotal?.toLocaleString() || 0}</div>
                        <div className="quick-stat-label">Total XP</div>
                    </div>
                    <div className="quick-stat animate-slide-up" style={{ animationDelay: '0.3s' }}>
                        <div className="quick-stat-icon">🔥</div>
                        <div className="quick-stat-value">{stats?.currentStreak || 0}</div>
                        <div className="quick-stat-label">Day Streak</div>
                    </div>
                    <div className="quick-stat animate-slide-up" style={{ animationDelay: '0.4s' }}>
                        <div className="quick-stat-icon">🏆</div>
                        <div className="quick-stat-value">{stats?.badges?.length || 0}</div>
                        <div className="quick-stat-label">Badges</div>
                    </div>
                </div>

                {/* AI Insights */}
                {stats?.unreadInsights?.length > 0 && (
                    <div className="card animate-slide-up">
                        <div className="card-header">
                            <h3 className="card-title">🤖 AI Coach</h3>
                        </div>
                        {stats.unreadInsights.map((insight) => (
                            <div
                                key={insight.id}
                                className={`ai-insight ${insight.risk_score > 0.7 ? 'high-risk' : ''}`}
                            >
                                <div className="ai-insight-header">
                                    <span className="ai-insight-badge">{insight.insight_type}</span>
                                </div>
                                <p className="ai-insight-message">{insight.message}</p>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-3)' }}>
                                    <span className="ai-insight-time">
                                        {new Date(insight.created_at).toLocaleString()}
                                    </span>
                                    <button
                                        className="btn btn-ghost"
                                        onClick={() => dismissInsight(insight.id)}
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Recent Activity Preview */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📚 Recent Activity</h3>
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                            <button className="btn btn-ghost" onClick={refresh} title="Refresh">
                                🔄
                            </button>
                            <button className="btn btn-ghost" onClick={() => setActiveTab('activity')}>
                                View All
                            </button>
                        </div>
                    </div>
                    <div className="activity-timeline">
                        {activities?.length > 0 ? (
                            activities.slice(0, 5).map((activity) => (
                                <div key={activity.id} className="activity-item">
                                    <div className={`activity-icon ${activity.platform}`}>
                                        {getPlatformIcon(activity.platform)}
                                    </div>
                                    <div className="activity-content">
                                        <div className="activity-title">{activity.page_title || activity.platform || 'Learning Session'}</div>
                                        <div className="activity-meta">
                                            <span>{formatDuration(activity.duration_seconds)}</span>
                                            <span className="activity-xp">+{calculateXPDisplay(activity)} XP</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
                                <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-3)' }}>📖</div>
                                <p style={{ marginBottom: 'var(--space-3)' }}>No activity yet</p>
                                <p style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: 'var(--space-4)' }}>
                                    Start a focus session and browse educational sites to track your learning!
                                </p>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => setShowPlatformsModal(true)}
                                    style={{ fontSize: '0.9rem' }}
                                >
                                    🚀 Start Learning
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Sidebar Column */}
            <div className="student-sidebar">
                {/* Focus Session Control */}
                <StudySessionCard />

                {/* Streak */}
                {/* Heatmap & Streak */}
                <ActivityHeatmap
                    dailySummaries={dailySummaries}
                    currentStreak={stats?.currentStreak || 0}
                />

                {/* XP Progress */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">🎯 Goal Progress</h3>
                    </div>
                    <XPBar
                        currentXP={stats?.levelInfo?.xpInLevel || 0}
                        requiredXP={stats?.levelInfo?.xpNeeded || 500}
                        progress={stats?.levelInfo?.progress || 0}
                    />
                </div>

                {/* Badges Preview */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">🏅 Badges</h3>
                        <button className="btn btn-ghost" onClick={() => setActiveTab('achievements')}>
                            View All
                        </button>
                    </div>
                    <BadgeDisplay badges={(stats?.badges || []).slice(0, 4)} />
                    <div style={{ textAlign: 'center', marginTop: 'var(--space-4)', fontSize: '0.9em', color: 'var(--color-text-secondary)' }}>
                        {stats?.badges?.length || 0}/12 Earned
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className={`app-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
            {/* Sidebar */}
            <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
                <button
                    className="sidebar-toggle"
                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                    title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {sidebarCollapsed ? '→' : '←'}
                </button>

                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🎓</div>
                    {!sidebarCollapsed && <span className="sidebar-logo-text">OLM</span>}
                </div>

                <nav className="sidebar-nav">
                    <button
                        className={`sidebar-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                        onClick={() => setActiveTab('dashboard')}
                        title="Dashboard"
                    >
                        <span>📊</span>
                        {!sidebarCollapsed && 'Dashboard'}
                    </button>
                    <button
                        className={`sidebar-nav-item ${activeTab === 'activity' ? 'active' : ''}`}
                        onClick={() => setActiveTab('activity')}
                        title="Activity"
                    >
                        <span>📚</span>
                        {!sidebarCollapsed && 'Activity'}
                    </button>
                    <button
                        className={`sidebar-nav-item ${activeTab === 'achievements' ? 'active' : ''}`}
                        onClick={() => setActiveTab('achievements')}
                        title="Achievements"
                    >
                        <span>🏆</span>
                        {!sidebarCollapsed && 'Achievements'}
                    </button>
                    <button
                        className={`sidebar-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
                        onClick={() => setActiveTab('settings')}
                        title="Settings"
                    >
                        <span>⚙️</span>
                        {!sidebarCollapsed && 'Settings'}
                    </button>
                </nav>

                <div className="sidebar-user">
                    <div className="sidebar-user-avatar">
                        {firstName[0]?.toUpperCase()}
                    </div>
                    {!sidebarCollapsed && (
                        <div className="sidebar-user-info">
                            <div className="sidebar-user-name">{profile?.display_name}</div>
                            <div className="sidebar-user-role">{profile?.role}</div>
                        </div>
                    )}
                </div>

                {/* Logout Button */}
                <button
                    className="btn btn-logout"
                    onClick={signOut}
                    style={{
                        width: '100%',
                        marginTop: 'var(--space-4)',
                        padding: 'var(--space-3) var(--space-4)',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: 'var(--radius-lg)',
                        color: '#ef4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 'var(--space-2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        fontWeight: '500'
                    }}
                    onMouseOver={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                        e.currentTarget.style.borderColor = '#ef4444';
                    }}
                    onMouseOut={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                        e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                    }}
                >
                    🚪 Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                {/* Connection Status Indicator */}
                <div style={{
                    position: 'fixed',
                    bottom: 'var(--space-4)',
                    right: 'var(--space-4)',
                    padding: 'var(--space-2) var(--space-3)',
                    background: stats?.connectionStatus === 'connected' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${stats?.connectionStatus === 'connected' ? '#22c55e' : '#ef4444'}`,
                    borderRadius: 'var(--radius-full)',
                    color: stats?.connectionStatus === 'connected' ? '#15803d' : '#b91c1c',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    zIndex: 100,
                    pointerEvents: 'none'
                }}>
                    <span style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: stats?.connectionStatus === 'connected' ? '#22c55e' : '#ef4444',
                        boxShadow: stats?.connectionStatus === 'connected' ? '0 0 8px #22c55e' : 'none'
                    }}></span>
                    {stats?.connectionStatus === 'connected' ? 'Live' : 'Syncing...'}
                </div>

                {/* Header */}
                <div className="dashboard-header">
                    <div className="dashboard-greeting">
                        <h1 className="dashboard-title">{greeting}, {firstName}! 👋</h1>
                        <p className="dashboard-subtitle">
                            {stats?.currentStreak > 0
                                ? `You're on a ${stats.currentStreak}-day streak! Keep it up!`
                                : "Start learning today to begin your streak!"}
                        </p>
                    </div>
                    <div className="dashboard-actions">
                        <button
                            className="btn btn-secondary notification-btn"
                            onClick={() => setShowMessageCenter(true)}
                            style={{ position: 'relative' }}
                        >
                            📬 Messages
                            {unreadCount > 0 && (
                                <span style={{
                                    position: 'absolute',
                                    top: -4,
                                    right: -4,
                                    background: '#ef4444',
                                    color: 'white',
                                    borderRadius: '50%',
                                    width: 20,
                                    height: 20,
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>
                        <button
                            className="btn btn-primary btn-glow"
                            onClick={() => setShowPlatformsModal(true)}
                        >
                            🚀 Start Learning
                        </button>
                    </div>
                </div>

                {/* Render Views */}
                {renderContent()}
            </main>

            {/* Learning Platforms Modal */}
            <LearningPlatformsModal
                isOpen={showPlatformsModal}
                onClose={() => setShowPlatformsModal(false)}
            />

            {/* Message Center Modal */}
            {showMessageCenter && (
                <MessageCenter
                    onClose={() => {
                        setShowMessageCenter(false);
                        // Refresh unread count after closing
                        getUnreadCount(user.id).then(setUnreadCount).catch(console.error);
                    }}
                />
            )}
        </div>
    );
}

// Helper functions (unchanged)
function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

function getPlatformIcon(platform) {
    const icons = {
        youtube: '▶️',
        udemy: '🎓',
        coursera: '📘',
        khan_academy: '🧠',
        google_docs: '📄',
        linkedin_learning: '💼',
        other: '📚'
    };
    return icons[platform] || icons.other;
}

function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
}

function calculateXPDisplay(activity) {
    // Simplified XP calculation for display
    return Math.floor(activity.duration_seconds / 60) * 5;
}

export default StudentDashboard;
