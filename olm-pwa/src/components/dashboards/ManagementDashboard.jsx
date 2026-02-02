// =====================================================
// MANAGEMENT DASHBOARD COMPONENT
// Institutional analytics for management
// =====================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { getInstitutionStats } from '../../services/gamification';
import SitesManagement from '../admin/SitesManagement';
import '../../styles/dashboard.css';

function ManagementDashboard() {
    const { user, profile, signOut } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeView, setActiveView] = useState('overview');

    useEffect(() => {
        async function loadStats() {
            try {
                const data = await getInstitutionStats(profile?.institution_id);
                setStats(data);
            } catch (err) {
                console.error('Error loading stats:', err);
            } finally {
                setLoading(false);
            }
        }
        if (profile?.institution_id) {
            loadStats();
        } else {
            setLoading(false);
        }
    }, [profile?.institution_id]);

    const firstName = profile?.display_name?.split(' ')[0] || 'Admin';

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🎓</div>
                    <span className="sidebar-logo-text">OLM</span>
                </div>

                <nav className="sidebar-nav">
                    <button
                        className={`sidebar-nav-item ${activeView === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveView('overview')}
                    >
                        <span>📊</span>
                        Overview
                    </button>
                    <button
                        className={`sidebar-nav-item ${activeView === 'sites' ? 'active' : ''}`}
                        onClick={() => setActiveView('sites')}
                    >
                        <span>🌐</span>
                        Sites Management
                    </button>
                    <button className="sidebar-nav-item">
                        <span>🏫</span>
                        Departments
                    </button>
                    <button className="sidebar-nav-item">
                        <span>👨‍🏫</span>
                        Teachers
                    </button>
                    <button className="sidebar-nav-item">
                        <span>👨‍🎓</span>
                        Students
                    </button>
                    <button className="sidebar-nav-item">
                        <span>📈</span>
                        Reports
                    </button>
                    <button className="sidebar-nav-item">
                        <span>⚙️</span>
                        Settings
                    </button>
                </nav>

                <div className="sidebar-user">
                    <div className="sidebar-user-avatar">
                        {firstName[0]?.toUpperCase()}
                    </div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{profile?.display_name}</div>
                        <div className="sidebar-user-role">{profile?.role}</div>
                    </div>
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
                <div className="dashboard-header">
                    <div className="dashboard-greeting">
                        <h1 className="dashboard-title">Institution Overview</h1>
                        <p className="dashboard-subtitle">
                            Track organization-wide learning metrics and engagement
                        </p>
                    </div>
                    <div className="dashboard-actions">
                        <button className="btn btn-secondary">
                            📥 Export Report
                        </button>
                        <button className="btn btn-primary">
                            ⚙️ Configure
                        </button>
                    </div>
                </div>

                {activeView === 'sites' ? (
                    <SitesManagement />
                ) : (
                    <div className="management-dashboard">
                        {/* Institution Stats */}
                        <div className="institution-stats">
                            <div className="institution-stat">
                                <div className="institution-stat-header">
                                    <div className="institution-stat-icon students">👨‍🎓</div>
                                    <span className="institution-stat-change positive">+12%</span>
                                </div>
                                <div className="institution-stat-value">
                                    {loading ? '...' : stats?.totalStudents || 0}
                                </div>
                                <div className="institution-stat-label">Total Students</div>
                            </div>

                            <div className="institution-stat">
                                <div className="institution-stat-header">
                                    <div className="institution-stat-icon xp">⚡</div>
                                    <span className="institution-stat-change positive">+8%</span>
                                </div>
                                <div className="institution-stat-value">
                                    {loading ? '...' : (stats?.totalXP?.toLocaleString() || 0)}
                                </div>
                                <div className="institution-stat-label">Total XP Earned</div>
                            </div>

                            <div className="institution-stat">
                                <div className="institution-stat-header">
                                    <div className="institution-stat-icon streak">🔥</div>
                                    <span className="institution-stat-change positive">+5%</span>
                                </div>
                                <div className="institution-stat-value">
                                    {loading ? '...' : stats?.averageStreak || 0}
                                </div>
                                <div className="institution-stat-label">Avg. Streak Days</div>
                            </div>

                            <div className="institution-stat">
                                <div className="institution-stat-header">
                                    <div className="institution-stat-icon active">🟢</div>
                                    <span className="institution-stat-change positive">+15%</span>
                                </div>
                                <div className="institution-stat-value">
                                    {loading ? '...' : stats?.activeToday || 0}
                                </div>
                                <div className="institution-stat-label">Active Today</div>
                            </div>
                        </div>

                        {/* Engagement Chart Placeholder */}
                        <div className="chart-container">
                            <div className="chart-header">
                                <h3 className="chart-title">📈 Weekly Engagement Trends</h3>
                                <div className="dashboard-actions">
                                    <button className="btn btn-ghost">Week</button>
                                    <button className="btn btn-secondary">Month</button>
                                    <button className="btn btn-ghost">Year</button>
                                </div>
                            </div>
                            <div style={{
                                height: 300,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--color-text-secondary)'
                            }}>
                                <p>📊 Chart visualization would be rendered here using a library like Chart.js or Recharts</p>
                            </div>
                        </div>

                        {/* Department Breakdown */}
                        <div className="card">
                            <div className="card-header">
                                <h3 className="card-title">🏫 Department Performance</h3>
                                <button className="btn btn-ghost">View All</button>
                            </div>
                            <div className="leaderboard-list">
                                {[
                                    { name: 'Computer Science', students: 142, xp: 284000, streak: 4.2 },
                                    { name: 'Engineering', students: 98, xp: 196000, streak: 3.8 },
                                    { name: 'Business', students: 76, xp: 152000, streak: 3.1 },
                                    { name: 'Arts & Humanities', students: 54, xp: 108000, streak: 2.9 }
                                ].map((dept, index) => (
                                    <div key={dept.name} className="leaderboard-item">
                                        <div className={`leaderboard-rank ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}`}>
                                            {index + 1}
                                        </div>
                                        <div className="leaderboard-info" style={{ flex: 1 }}>
                                            <div className="leaderboard-name">{dept.name}</div>
                                            <div className="leaderboard-stats">{dept.students} students</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div className="leaderboard-xp">{dept.xp.toLocaleString()} XP</div>
                                            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-streak)' }}>
                                                🔥 {dept.streak} avg streak
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default ManagementDashboard;
