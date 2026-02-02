// =====================================================
// ENHANCED STUDENT DASHBOARD
// Modern redesign with fixed stats, animations, and responsive design
// =====================================================

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useGamification } from '../../hooks/useGamification';
import XPBar from '../gamification/XPBar';
import StreakCounter from '../gamification/StreakCounter';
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
import { syncActivity } from '../../services/supabase';
import '../../styles/enhanced-dashboard.css';

function EnhancedStudentDashboard() {
    const { user, profile, signOut } = useAuth();
    const { stats, activities, loading, error, dismissInsight, refresh } = useGamification(user?.id);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [showPlatformsModal, setShowPlatformsModal] = useState(false);
    const [showMessageCenter, setShowMessageCenter] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [syncingTest, setSyncingTest] = useState(false);

    // Enhanced stats calculation with fallbacks
    const enhancedStats = useMemo(() => {
        if (!stats) return {
            xpTotal: 0,
            xpToday: 0,
            currentStreak: 0,
            longestStreak: 0,
            badges: [],
            level: 1,
            levelInfo: { level: 1, title: 'Novice Learner', progress: 0, xpNeeded: 500, xpInLevel: 0 }
        };

        return {
            xpTotal: stats.xpTotal || 0,
            xpToday: stats.xpToday || 0,
            currentStreak: stats.currentStreak || 0,
            longestStreak: stats.longestStreak || 0,
            badges: stats.badges || [],
            level: stats.level || 1,
            levelInfo: stats.levelInfo || { level: 1, title: 'Novice Learner', progress: 0, xpNeeded: 500, xpInLevel: 0 }
        };
    }, [stats]);

    // Calculate total learning time from activities
    const totalLearningTime = useMemo(() => {
        if (!activities?.length) return 0;
        return activities.reduce((total, activity) => total + (activity.duration_seconds || 0), 0);
    }, [activities]);

    // Format time helper
    const formatTime = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    };

    // Load unread notification count
    useEffect(() => {
        if (!user?.id) return;

        const loadNotifications = async () => {
            try {
                const count = await getUnreadCount(user.id);
                setUnreadCount(count);
            } catch (err) {
                console.error('Failed to load notifications:', err);
            }
        };

        loadNotifications();

        const channel = subscribeToNotifications(user.id, () => {
            setUnreadCount(prev => prev + 1);
        });

        return () => channel.unsubscribe();
    }, [user?.id]);

    // Enhanced refresh with visual feedback
    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await refresh();
        } finally {
            setTimeout(() => setIsRefreshing(false), 1000);
        }
    };

    // Test sync function to verify database connection
    const handleTestSync = async () => {
        if (!user?.id) {
            alert('Please login first');
            return;
        }

        setSyncingTest(true);
        try {
            const result = await syncActivity(
                user.id,
                'test_sync',
                300,
                window.location.href,
                'Test Learning Session'
            );
            console.log('✅ Test sync successful:', result);
            alert('✅ Database connection successful! Click Refresh to see updated stats.');
            await handleRefresh();
        } catch (err) {
            console.error('❌ Sync failed:', err);
            alert('❌ Database connection failed: ' + err.message);
        } finally {
            setSyncingTest(false);
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="loading-animation">
                    <div className="loading-spinner"></div>
                    <div className="loading-bubbles">
                        <div className="bubble"></div>
                        <div className="bubble"></div>
                        <div className="bubble"></div>
                    </div>
                </div>
                <p className="loading-text">Loading your learning dashboard...</p>
            </div>
        );
    }

    // Error state with recovery options
    if (error) {
        return (
            <div className="dashboard-error">
                <div className="error-content">
                    <div className="error-icon">⚠️</div>
                    <h2>Dashboard Connection Error</h2>
                    <p className="error-message">{error}</p>
                    <div className="error-actions">
                        <button className="btn btn-primary" onClick={handleRefresh}>
                            🔄 Retry Connection
                        </button>
                        <button className="btn btn-secondary" onClick={handleTestSync} disabled={syncingTest}>
                            {syncingTest ? '⏳ Testing...' : '🧪 Test Database'}
                        </button>
                        <button className="btn btn-outline" onClick={() => window.location.reload()}>
                            🔄 Reload Page
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const greeting = getGreeting();
    const firstName = profile?.display_name?.split(' ')[0] || 'Learner';

    // Render content based on active tab
    const renderContent = () => {
        switch (activeTab) {
            case 'activity':
                return <ActivityView activities={activities} onRefresh={handleRefresh} />;
            case 'achievements':
                return <AchievementsView stats={enhancedStats} />;
            case 'settings':
                return <SettingsView />;
            case 'dashboard':
            default:
                return renderDashboardContent();
        }
    };

    // Enhanced dashboard content
    const renderDashboardContent = () => (
        <div className="enhanced-dashboard">
            {/* Hero Section with Motivational Quote */}
            <div className="hero-section animate-fade-in-up">
                <MotivationalQuote />
            </div>

            {/* Stats Overview Grid */}
            <div className="stats-overview">
                <div className="stats-grid">
                    <StatCard 
                        icon="⚡" 
                        title="Total XP" 
                        value={enhancedStats.xpTotal?.toLocaleString() || '0'} 
                        subtitle="Learning points earned"
                        color="var(--color-primary-500)"
                        delay="0.1s"
                    />
                    <StatCard 
                        icon="🔥" 
                        title="Current Streak" 
                        value={enhancedStats.currentStreak || '0'} 
                        subtitle="Days in a row"
                        color="var(--color-streak)"
                        delay="0.2s"
                    />
                    <StatCard 
                        icon="⏱️" 
                        title="Learning Time" 
                        value={formatTime(totalLearningTime)} 
                        subtitle="Total time spent"
                        color="var(--color-secondary-500)"
                        delay="0.3s"
                    />
                    <StatCard 
                        icon="🏆" 
                        title="Badges" 
                        value={enhancedStats.badges?.length || '0'} 
                        subtitle="Achievements earned"
                        color="var(--color-accent-from)"
                        delay="0.4s"
                    />
                </div>
            </div>

            {/* Level Progress Section */}
            <div className="level-section animate-fade-in" style={{ animationDelay: '0.5s' }}>
                <div className="level-card">
                    <LevelProgress
                        level={enhancedStats.level}
                        levelInfo={enhancedStats.levelInfo}
                        xpTotal={enhancedStats.xpTotal}
                    />
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="dashboard-content-grid">
                {/* Left Column */}
                <div className="dashboard-main-content">
                    {/* AI Insights */}
                    {enhancedStats.unreadInsights?.length > 0 && (
                        <div className="ai-insights-section animate-fade-in" style={{ animationDelay: '0.6s' }}>
                            <div className="section-header">
                                <h3>🤖 AI Coach Insights</h3>
                                <div className="header-actions">
                                    <button className="btn btn-ghost" onClick={handleRefresh} disabled={isRefreshing}>
                                        {isRefreshing ? '🔄' : '🔄 Refresh'}
                                    </button>
                                </div>
                            </div>
                            <div className="insights-container">
                                {enhancedStats.unreadInsights.map((insight, index) => (
                                    <AICard 
                                        key={insight.id} 
                                        insight={insight} 
                                        onDismiss={dismissInsight}
                                        delay={`${0.7 + index * 0.1}s`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Recent Activity */}
                    <div className="activity-section animate-fade-in" style={{ animationDelay: '0.8s' }}>
                        <div className="section-header">
                            <h3>📚 Recent Learning Activity</h3>
                            <div className="header-actions">
                                <button className="btn btn-ghost" onClick={handleRefresh} disabled={isRefreshing} title="Refresh">
                                    {isRefreshing ? '🔄' : '🔄'}
                                </button>
                                <button className="btn btn-ghost" onClick={() => setActiveTab('activity')}>
                                    View All
                                </button>
                            </div>
                        </div>
                        <ActivityTimeline activities={activities} />
                    </div>
                </div>

                {/* Right Sidebar */}
                <div className="dashboard-sidebar">
                    {/* Study Session Control */}
                    <div className="sidebar-card animate-fade-in" style={{ animationDelay: '0.9s' }}>
                        <StudySessionCard />
                    </div>

                    {/* Streak Counter */}
                    <div className="sidebar-card animate-fade-in" style={{ animationDelay: '1.0s' }}>
                        <div className="card-header">
                            <h3>🔥 Learning Streak</h3>
                        </div>
                        <StreakCounter
                            currentStreak={enhancedStats.currentStreak}
                            longestStreak={enhancedStats.longestStreak}
                            lastActiveDate={enhancedStats.lastActiveDate}
                        />
                    </div>

                    {/* XP Progress */}
                    <div className="sidebar-card animate-fade-in" style={{ animationDelay: '1.1s' }}>
                        <div className="card-header">
                            <h3>⚡ XP Progress</h3>
                        </div>
                        <XPBar
                            currentXP={enhancedStats.levelInfo?.xpInLevel || 0}
                            requiredXP={enhancedStats.levelInfo?.xpNeeded || 500}
                            progress={enhancedStats.levelInfo?.progress || 0}
                        />
                        <div className="xp-details">
                            <span>{enhancedStats.levelInfo?.xpInLevel || 0} / {enhancedStats.levelInfo?.xpNeeded || 500} XP</span>
                            <span>Level {enhancedStats.level}</span>
                        </div>
                    </div>

                    {/* Badges Preview */}
                    <div className="sidebar-card animate-fade-in" style={{ animationDelay: '1.2s' }}>
                        <div className="card-header">
                            <h3>🏅 Badges</h3>
                            <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('achievements')}>
                                View All
                            </button>
                        </div>
                        <BadgeDisplay badges={enhancedStats.badges.slice(0, 4)} />
                        <div className="badges-summary">
                            {enhancedStats.badges?.length || 0} of 12 badges earned
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className={`enhanced-app-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
            {/* Enhanced Sidebar */}
            <EnhancedSidebar 
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                sidebarCollapsed={sidebarCollapsed}
                setSidebarCollapsed={setSidebarCollapsed}
                profile={profile}
                firstName={firstName}
                signOut={signOut}
                unreadCount={unreadCount}
                setShowMessageCenter={setShowMessageCenter}
            />

            {/* Main Content */}
            <main className="enhanced-main-content">
                {/* Enhanced Header */}
                <div className="enhanced-dashboard-header">
                    <div className="header-greeting">
                        <h1 className="dashboard-title">
                            {greeting}, <span className="highlight-text">{firstName}</span>! 👋
                        </h1>
                        <p className="dashboard-subtitle">
                            {enhancedStats.currentStreak > 0
                                ? `🔥 You're on a ${enhancedStats.currentStreak}-day learning streak! Keep it up!`
                                : "🚀 Start learning today to begin your streak!"}
                        </p>
                    </div>
                    <div className="header-actions">
                        <button
                            className="btn btn-secondary notification-btn"
                            onClick={() => setShowMessageCenter(true)}
                        >
                            📬 Messages
                            {unreadCount > 0 && (
                                <span className="notification-badge">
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

                {/* Dashboard Content */}
                {renderContent()}
            </main>

            {/* Modals */}
            <LearningPlatformsModal
                isOpen={showPlatformsModal}
                onClose={() => setShowPlatformsModal(false)}
            />

            {showMessageCenter && (
                <MessageCenter
                    onClose={() => {
                        setShowMessageCenter(false);
                        getUnreadCount(user.id).then(setUnreadCount).catch(console.error);
                    }}
                />
            )}
        </div>
    );
}

// Helper Components
const EnhancedSidebar = ({ 
    activeTab, setActiveTab, sidebarCollapsed, setSidebarCollapsed, 
    profile, firstName, signOut, unreadCount, setShowMessageCenter 
}) => (
    <aside className={`enhanced-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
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
            {[
                { id: 'dashboard', icon: '📊', label: 'Dashboard' },
                { id: 'activity', icon: '📚', label: 'Activity' },
                { id: 'achievements', icon: '🏆', label: 'Achievements' },
                { id: 'settings', icon: '⚙️', label: 'Settings' }
            ].map(item => (
                <button
                    key={item.id}
                    className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                >
                    <span>{item.icon}</span>
                    {!sidebarCollapsed && item.label}
                </button>
            ))}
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

        <button
            className="btn btn-logout"
            onClick={signOut}
        >
            🚪 Logout
        </button>
    </aside>
);

const StatCard = ({ icon, title, value, subtitle, color, delay }) => (
    <div 
        className="stat-card animate-fade-in-up" 
        style={{ 
            animationDelay: delay,
            '--stat-color': color 
        }}
    >
        <div className="stat-icon">{icon}</div>
        <div className="stat-content">
            <div className="stat-value">{value}</div>
            <div className="stat-title">{title}</div>
            <div className="stat-subtitle">{subtitle}</div>
        </div>
    </div>
);

const AICard = ({ insight, onDismiss, delay }) => (
    <div 
        className={`ai-insight-card ${insight.risk_score > 0.7 ? 'high-risk' : ''} animate-fade-in`}
        style={{ animationDelay: delay }}
    >
        <div className="ai-card-header">
            <span className="ai-badge">{insight.insight_type}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => onDismiss(insight.id)}>
                Dismiss
            </button>
        </div>
        <p className="ai-message">{insight.message}</p>
        <div className="ai-timestamp">
            {new Date(insight.created_at).toLocaleString()}
        </div>
    </div>
);

const ActivityTimeline = ({ activities }) => {
    if (!activities?.length) {
        return (
            <div className="empty-activity">
                <div className="empty-icon">📖</div>
                <h3>No learning activity yet</h3>
                <p>Start a focus session and browse educational sites to track your progress!</p>
                <button className="btn btn-primary">
                    🚀 Start Learning
                </button>
            </div>
        );
    }

    return (
        <div className="activity-timeline">
            {activities.slice(0, 5).map((activity, index) => (
                <ActivityItem key={activity.id} activity={activity} delay={`${index * 0.1}s`} />
            ))}
        </div>
    );
};

const ActivityItem = ({ activity, delay }) => {
    const platformIcons = {
        youtube: '▶️', udemy: '🎓', coursera: '📘', khan_academy: '🧠',
        google_docs: '📄', linkedin_learning: '💼', other: '📚'
    };

    const formatDuration = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    };

    const calculateXP = (activity) => Math.floor((activity.duration_seconds || 0) / 60) * 5;

    return (
        <div className="activity-item animate-fade-in" style={{ animationDelay: delay }}>
            <div className={`activity-platform-icon ${activity.platform}`}>
                {platformIcons[activity.platform] || platformIcons.other}
            </div>
            <div className="activity-content">
                <div className="activity-title">
                    {activity.page_title || activity.platform || 'Learning Session'}
                </div>
                <div className="activity-meta">
                    <span className="duration">{formatDuration(activity.duration_seconds)}</span>
                    <span className="xp-gain">+{calculateXP(activity)} XP</span>
                </div>
            </div>
        </div>
    );
};

// Helper functions
function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

export default EnhancedStudentDashboard;