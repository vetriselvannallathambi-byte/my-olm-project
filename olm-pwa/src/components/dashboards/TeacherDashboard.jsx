// =====================================================
// TEACHER DASHBOARD COMPONENT
// Fully dynamic with all functional sections
// =====================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../auth/AuthProvider';
import {
    getAssignedStudentsWithDetails,
    getAllStudents,
    assignStudent,
    removeAssignment,
    subscribeToStudentUpdates,
    getLevelInfo
} from '../../services/gamification';
import {
    getNotificationSettings,
    saveNotificationSettings,
    getAIRecommendation,
    sendMessage,
    setStudentGoals,
    sendCelebration
} from '../../services/teacherService';
import '../../styles/dashboard.css';

function TeacherDashboard() {
    const { user, profile, signOut } = useAuth();
    const [students, setStudents] = useState([]);
    const [allStudents, setAllStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [addingStudent, setAddingStudent] = useState(false);
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [activeTab, setActiveTab] = useState('dashboard');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('name');

    // Modal states
    const [showMessageModal, setShowMessageModal] = useState(false);
    const [showGoalsModal, setShowGoalsModal] = useState(false);
    const [showCelebrationModal, setShowCelebrationModal] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [aiMessage, setAiMessage] = useState('');
    const [aiGoals, setAiGoals] = useState('');
    const [loadingAI, setLoadingAI] = useState(false);
    const [sendingAction, setSendingAction] = useState(false);
    const [actionSuccess, setActionSuccess] = useState('');

    // Notification settings
    const [notifSettings, setNotifSettings] = useState({
        email_at_risk: true,
        weekly_summary: true,
        milestone_notifications: false,
        daily_digest: false
    });
    const [savingSettings, setSavingSettings] = useState(false);

    const firstName = profile?.display_name?.split(' ')[0] || 'Teacher';

    // Load assigned students
    const loadStudents = useCallback(async () => {
        try {
            setError(null);
            const data = await getAssignedStudentsWithDetails(user.id);
            setStudents(data || []);
        } catch (err) {
            console.error('Error loading students:', err);
            // Don't show error for missing table - just show empty
            if (err.message?.includes('assignments')) {
                setStudents([]);
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    }, [user.id]);

    // Load all students for dropdown
    const loadAllStudents = async () => {
        try {
            const data = await getAllStudents();
            setAllStudents(data || []);
        } catch (err) {
            console.error('Error loading all students:', err);
        }
    };

    useEffect(() => {
        loadStudents();
        loadAllStudents();

        // Load notification settings
        getNotificationSettings(user.id).then(settings => {
            if (settings) setNotifSettings(settings);
        }).catch(console.error);

        // Subscribe to real-time updates
        let unsubscribe = () => { };
        try {
            unsubscribe = subscribeToStudentUpdates(user.id, loadStudents);
        } catch (e) {
            console.log('Real-time subscription not available');
        }
        return () => unsubscribe();
    }, [user.id, loadStudents]);

    // Handle notification toggle
    const handleNotifToggle = async (key) => {
        const updated = { ...notifSettings, [key]: !notifSettings[key] };
        setNotifSettings(updated);
        setSavingSettings(true);
        try {
            await saveNotificationSettings(user.id, updated);
        } catch (err) {
            console.error('Failed to save settings:', err);
        } finally {
            setSavingSettings(false);
        }
    };

    // Open message modal with AI suggestion
    const openMessageModal = async (student) => {
        setSelectedStudent(student);
        setShowMessageModal(true);
        setLoadingAI(true);
        try {
            const msg = await getAIRecommendation({
                name: student.profile?.display_name,
                streak: student.streaks?.current_streak || 0,
                xp: student.points?.xp_total || 0
            }, 'motivation');
            setAiMessage(msg);
        } catch (e) {
            setAiMessage('Keep going! Your learning journey matters.');
        } finally {
            setLoadingAI(false);
        }
    };

    // Open goals modal with AI suggestions
    const openGoalsModal = async (student) => {
        setSelectedStudent(student);
        setShowGoalsModal(true);
        setLoadingAI(true);
        try {
            const goals = await getAIRecommendation({
                name: student.profile?.display_name,
                streak: student.streaks?.current_streak || 0
            }, 'goals');
            setAiGoals(goals);
        } catch (e) {
            setAiGoals('1. Complete one lesson\n2. Review notes\n3. Practice 15 min');
        } finally {
            setLoadingAI(false);
        }
    };

    // Send message to student
    const handleSendMessage = async () => {
        if (!aiMessage.trim() || !selectedStudent) return;
        setSendingAction(true);
        try {
            await sendMessage(user.id, selectedStudent.student_id, aiMessage);
            setActionSuccess('Message sent successfully! 🎉');
            setTimeout(() => { setShowMessageModal(false); setActionSuccess(''); }, 1500);
        } catch (err) {
            alert(err.message || 'Failed to send message');
        } finally {
            setSendingAction(false);
        }
    };

    // Send goals to student
    const handleSendGoals = async () => {
        if (!aiGoals.trim() || !selectedStudent) return;
        setSendingAction(true);
        try {
            const goalsArray = aiGoals.split('\n').filter(g => g.trim());
            await setStudentGoals(user.id, selectedStudent.student_id, goalsArray);
            setActionSuccess('Goals set successfully! 🎯');
            setTimeout(() => { setShowGoalsModal(false); setActionSuccess(''); }, 1500);
        } catch (err) {
            alert(err.message || 'Failed to set goals');
        } finally {
            setSendingAction(false);
        }
    };

    // Send celebration
    const handleCelebration = async (student, achievement) => {
        try {
            await sendCelebration(user.id, student.student_id, achievement);
            setActionSuccess('Celebration sent! 🏆');
            setTimeout(() => setActionSuccess(''), 2000);
        } catch (err) {
            alert(err.message || 'Failed to send');
        }
    };



    // Add student handler
    const handleAddStudent = async () => {
        if (!selectedStudentId) return;

        setAddingStudent(true);
        try {
            await assignStudent(user.id, selectedStudentId);
            await loadStudents();
            setShowAddModal(false);
            setSelectedStudentId('');
        } catch (err) {
            alert(err.message || 'Error adding student');
        } finally {
            setAddingStudent(false);
        }
    };

    // Remove student handler
    const handleRemoveStudent = async (studentId) => {
        if (!window.confirm('Are you sure you want to remove this student?')) return;

        try {
            await removeAssignment(user.id, studentId);
            await loadStudents();
        } catch (err) {
            alert(err.message || 'Error removing student');
        }
    };

    // Get risk level
    const getRiskLevel = (student) => {
        const streak = student.streaks?.current_streak || 0;
        if (streak >= 3) return 'low';
        if (streak >= 1) return 'medium';
        return 'high';
    };

    // Filter out already assigned students
    const availableStudents = allStudents.filter(
        s => !students.some(assigned => assigned.student_id === s.id)
    );

    // Calculate stats
    const activeToday = students.filter(s => s.streaks?.current_streak > 0).length;
    const atRisk = students.filter(s => !s.streaks?.current_streak).length;
    const avgStreak = students.length > 0
        ? Math.round(students.reduce((sum, s) => sum + (s.streaks?.current_streak || 0), 0) / students.length * 10) / 10
        : 0;
    const totalXP = students.reduce((sum, s) => sum + (s.points?.xp_total || 0), 0);

    // Filter and sort students for Students tab
    const filteredStudents = students
        .filter(s => {
            if (!searchTerm) return true;
            const name = s.profile?.display_name?.toLowerCase() || '';
            const email = s.profile?.email?.toLowerCase() || '';
            return name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'xp':
                    return (b.points?.xp_total || 0) - (a.points?.xp_total || 0);
                case 'streak':
                    return (b.streaks?.current_streak || 0) - (a.streaks?.current_streak || 0);
                case 'level':
                    return (b.points?.level || 1) - (a.points?.level || 1);
                case 'risk':
                    const riskOrder = { high: 0, medium: 1, low: 2 };
                    return riskOrder[getRiskLevel(a)] - riskOrder[getRiskLevel(b)];
                default:
                    return (a.profile?.display_name || '').localeCompare(b.profile?.display_name || '');
            }
        });

    // Get at-risk students for alerts
    const alertStudents = students.filter(s => getRiskLevel(s) === 'high' || getRiskLevel(s) === 'medium');

    // Render Dashboard View
    const renderDashboard = () => (
        <div className="teacher-dashboard">
            {/* Summary Stats */}
            <div className="quick-stats">
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.1s' }}>
                    <div className="quick-stat-icon">👥</div>
                    <div className="quick-stat-value">{students.length}</div>
                    <div className="quick-stat-label">Total Students</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="quick-stat-icon">🟢</div>
                    <div className="quick-stat-value">{activeToday}</div>
                    <div className="quick-stat-label">Active Today</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.3s' }}>
                    <div className="quick-stat-icon">⚠️</div>
                    <div className="quick-stat-value">{atRisk}</div>
                    <div className="quick-stat-label">At Risk</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.4s' }}>
                    <div className="quick-stat-icon">🔥</div>
                    <div className="quick-stat-value">{avgStreak}</div>
                    <div className="quick-stat-label">Avg Streak</div>
                </div>
            </div>

            {/* Recent Activity & Top Performers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 'var(--space-4)' }}>
                {/* Top Performers */}
                <div className="card animate-slide-up">
                    <div className="card-header">
                        <h3 className="card-title">🏆 Top Performers</h3>
                    </div>
                    <div style={{ padding: 'var(--space-4)' }}>
                        {students.length > 0 ? (
                            [...students]
                                .sort((a, b) => (b.points?.xp_total || 0) - (a.points?.xp_total || 0))
                                .slice(0, 5)
                                .map((student, index) => (
                                    <div key={student.student_id} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-3)',
                                        padding: 'var(--space-3)',
                                        borderBottom: index < 4 ? '1px solid var(--color-border)' : 'none'
                                    }}>
                                        <div style={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: '50%',
                                            background: index === 0 ? '#f59e0b' : index === 1 ? '#94a3b8' : index === 2 ? '#cd7f32' : 'var(--color-bg-tertiary)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                            color: index < 3 ? '#000' : 'var(--color-text)'
                                        }}>
                                            {index + 1}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 500 }}>{student.profile?.display_name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                Level {student.points?.level || 1}
                                            </div>
                                        </div>
                                        <div style={{ color: 'var(--color-xp)', fontWeight: 600 }}>
                                            {(student.points?.xp_total || 0).toLocaleString()} XP
                                        </div>
                                    </div>
                                ))
                        ) : (
                            <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: 'var(--space-4)' }}>
                                Add students to see performers
                            </p>
                        )}
                    </div>
                </div>

                {/* Students Needing Attention */}
                <div className="card animate-slide-up" style={{ animationDelay: '0.1s' }}>
                    <div className="card-header">
                        <h3 className="card-title">⚠️ Needs Attention</h3>
                    </div>
                    <div style={{ padding: 'var(--space-4)' }}>
                        {alertStudents.length > 0 ? (
                            alertStudents.slice(0, 5).map((student, index) => (
                                <div key={student.student_id} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--space-3)',
                                    padding: 'var(--space-3)',
                                    borderBottom: index < alertStudents.length - 1 ? '1px solid var(--color-border)' : 'none'
                                }}>
                                    <div className="student-avatar" style={{ width: 36, height: 36, fontSize: '0.9rem' }}>
                                        {student.profile?.display_name?.[0]?.toUpperCase() || '?'}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 500 }}>{student.profile?.display_name}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                            No activity for {student.streaks?.current_streak === 0 ? 'multiple' : '1'} days
                                        </div>
                                    </div>
                                    <span className={`risk-badge ${getRiskLevel(student)}`}>
                                        {getRiskLevel(student).toUpperCase()}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: 'var(--space-4)' }}>
                                <span style={{ fontSize: '2rem' }}>🎉</span>
                                <p style={{ marginTop: 'var(--space-2)' }}>All students are active!</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    // Render Students View
    const renderStudents = () => (
        <div className="teacher-dashboard">
            {/* Search and Filter */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
                <div style={{ padding: 'var(--space-4)', display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                    <input
                        type="text"
                        placeholder="🔍 Search students..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input"
                        style={{ flex: 1, minWidth: 200 }}
                    />
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="input"
                        style={{ minWidth: 150 }}
                    >
                        <option value="name">Sort by Name</option>
                        <option value="xp">Sort by XP</option>
                        <option value="level">Sort by Level</option>
                        <option value="streak">Sort by Streak</option>
                        <option value="risk">Sort by Risk</option>
                    </select>
                    <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                        + Add Student
                    </button>
                </div>
            </div>

            {/* Students Grid */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <div className="spinner"></div>
                </div>
            ) : filteredStudents.length > 0 ? (
                <div className="students-grid">
                    {filteredStudents.map((student, index) => (
                        <div key={student.student_id} className="student-card animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                            <div className="student-card-header">
                                <div className="student-avatar">
                                    {student.profile?.display_name?.[0]?.toUpperCase() || '?'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div className="student-name">{student.profile?.display_name}</div>
                                    <div className="student-email">{student.profile?.email}</div>
                                </div>
                                <button
                                    className="btn btn-ghost"
                                    onClick={() => handleRemoveStudent(student.student_id)}
                                    title="Remove student"
                                    style={{ color: '#ef4444', padding: '4px 8px' }}
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="student-stats">
                                <div className="student-stat">
                                    <div className="student-stat-value" style={{ color: 'var(--color-xp)' }}>
                                        {(student.points?.xp_total || 0).toLocaleString()}
                                    </div>
                                    <div className="student-stat-label">XP</div>
                                </div>
                                <div className="student-stat">
                                    <div className="student-stat-value" style={{ color: 'var(--color-level)' }}>
                                        {student.points?.level || 1}
                                    </div>
                                    <div className="student-stat-label">Level</div>
                                </div>
                                <div className="student-stat">
                                    <div className="student-stat-value" style={{ color: 'var(--color-streak)' }}>
                                        {student.streaks?.current_streak || 0}
                                    </div>
                                    <div className="student-stat-label">Streak</div>
                                </div>
                            </div>
                            <div style={{ marginTop: 'var(--space-3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span className={`risk-badge ${getRiskLevel(student)}`}>
                                    {getRiskLevel(student).toUpperCase()} RISK
                                </span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                    Today: +{student.points?.xp_today || 0} XP
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <p style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>👨‍🎓</p>
                    <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                        {searchTerm ? 'No students match your search.' : 'No students assigned yet.'}
                    </p>
                    {!searchTerm && (
                        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                            + Add Your First Student
                        </button>
                    )}
                </div>
            )}
        </div>
    );

    // Render Analytics View
    const renderAnalytics = () => (
        <div className="teacher-dashboard">
            {/* Overall Stats */}
            <div className="quick-stats">
                <div className="quick-stat animate-fade-in">
                    <div className="quick-stat-icon">⚡</div>
                    <div className="quick-stat-value">{totalXP.toLocaleString()}</div>
                    <div className="quick-stat-label">Total XP Earned</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.1s' }}>
                    <div className="quick-stat-icon">📊</div>
                    <div className="quick-stat-value">
                        {students.length > 0 ? Math.round(totalXP / students.length).toLocaleString() : 0}
                    </div>
                    <div className="quick-stat-label">Avg XP per Student</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="quick-stat-icon">🎯</div>
                    <div className="quick-stat-value">
                        {students.length > 0 ? Math.round((activeToday / students.length) * 100) : 0}%
                    </div>
                    <div className="quick-stat-label">Engagement Rate</div>
                </div>
                <div className="quick-stat animate-fade-in" style={{ animationDelay: '0.3s' }}>
                    <div className="quick-stat-icon">🏆</div>
                    <div className="quick-stat-value">
                        {students.length > 0 ? Math.max(...students.map(s => s.streaks?.longest_streak || 0)) : 0}
                    </div>
                    <div className="quick-stat-label">Best Streak</div>
                </div>
            </div>

            {/* Level Distribution */}
            <div className="card animate-slide-up">
                <div className="card-header">
                    <h3 className="card-title">📈 Level Distribution</h3>
                </div>
                <div style={{ padding: 'var(--space-4)' }}>
                    {[1, 2, 3, 4, 5, 6, 7].map(level => {
                        const count = students.filter(s => (s.points?.level || 1) === level).length;
                        const percentage = students.length > 0 ? (count / students.length) * 100 : 0;
                        return (
                            <div key={level} style={{ marginBottom: 'var(--space-3)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)', fontSize: '0.85rem' }}>
                                    <span>Level {level}</span>
                                    <span>{count} students ({percentage.toFixed(0)}%)</span>
                                </div>
                                <div style={{
                                    height: 8,
                                    background: 'var(--color-bg-tertiary)',
                                    borderRadius: 4,
                                    overflow: 'hidden'
                                }}>
                                    <div style={{
                                        width: `${percentage}%`,
                                        height: '100%',
                                        background: `hsl(${level * 40}, 70%, 50%)`,
                                        borderRadius: 4,
                                        transition: 'width 0.5s ease'
                                    }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Risk Distribution */}
            <div className="card animate-slide-up" style={{ marginTop: 'var(--space-4)' }}>
                <div className="card-header">
                    <h3 className="card-title">⚠️ Risk Analysis</h3>
                </div>
                <div style={{ padding: 'var(--space-4)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
                    {['low', 'medium', 'high'].map(risk => {
                        const count = students.filter(s => getRiskLevel(s) === risk).length;
                        const percentage = students.length > 0 ? (count / students.length) * 100 : 0;
                        const colors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
                        return (
                            <div key={risk} style={{
                                textAlign: 'center',
                                padding: 'var(--space-4)',
                                background: `${colors[risk]}15`,
                                borderRadius: 'var(--radius-lg)',
                                border: `1px solid ${colors[risk]}40`
                            }}>
                                <div style={{ fontSize: '2rem', fontWeight: 700, color: colors[risk] }}>{count}</div>
                                <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: colors[risk], fontWeight: 600 }}>
                                    {risk} Risk
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
                                    {percentage.toFixed(0)}% of class
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    // Render Alerts View
    const renderAlerts = () => (
        <div className="teacher-dashboard">
            <div className="card animate-fade-in">
                <div className="card-header">
                    <h3 className="card-title">🔔 Student Alerts</h3>
                    <span style={{
                        background: alertStudents.length > 0 ? 'var(--color-danger)' : 'var(--color-success)',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: 12,
                        fontSize: '0.8rem',
                        fontWeight: 600
                    }}>
                        {alertStudents.length} Alert{alertStudents.length !== 1 ? 's' : ''}
                    </span>
                </div>
                <div style={{ padding: 'var(--space-4)' }}>
                    {alertStudents.length > 0 ? (
                        alertStudents.map((student, index) => (
                            <div key={student.student_id} className="alert-item animate-slide-up" style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-4)',
                                padding: 'var(--space-4)',
                                background: getRiskLevel(student) === 'high' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                borderRadius: 'var(--radius-lg)',
                                marginBottom: index < alertStudents.length - 1 ? 'var(--space-3)' : 0,
                                border: `1px solid ${getRiskLevel(student) === 'high' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                                animationDelay: `${index * 0.05}s`
                            }}>
                                <div style={{ fontSize: '1.5rem' }}>
                                    {getRiskLevel(student) === 'high' ? '🚨' : '⚠️'}
                                </div>
                                <div className="student-avatar" style={{ width: 44, height: 44 }}>
                                    {student.profile?.display_name?.[0]?.toUpperCase() || '?'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{student.profile?.display_name}</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                                        {getRiskLevel(student) === 'high'
                                            ? '⚠️ No activity detected - student may need intervention'
                                            : '📉 Learning streak at risk - follow up recommended'}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Streak</div>
                                    <div style={{ fontWeight: 600, color: 'var(--color-streak)' }}>
                                        {student.streaks?.current_streak || 0} days
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                            <div style={{ fontSize: '4rem', marginBottom: 'var(--space-4)' }}>🎉</div>
                            <h3 style={{ marginBottom: 'var(--space-2)' }}>No Alerts!</h3>
                            <p style={{ color: 'var(--color-text-secondary)' }}>
                                All your students are on track. Keep up the great work!
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Tips */}
            <div className="card animate-fade-in" style={{ marginTop: 'var(--space-4)' }}>
                <div className="card-header">
                    <h3 className="card-title">💡 Tips for At-Risk Students</h3>
                </div>
                <div style={{ padding: 'var(--space-4)' }}>
                    {actionSuccess && (
                        <div style={{
                            background: 'rgba(34, 197, 94, 0.1)',
                            border: '1px solid rgba(34, 197, 94, 0.3)',
                            padding: 'var(--space-3)',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: 'var(--space-3)',
                            textAlign: 'center',
                            color: '#22c55e'
                        }}>
                            {actionSuccess}
                        </div>
                    )}
                    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                        <button
                            onClick={() => alertStudents[0] && openMessageModal(alertStudents[0])}
                            disabled={!alertStudents.length}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-3)',
                                padding: 'var(--space-3)',
                                background: 'var(--color-bg-tertiary)',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid transparent',
                                cursor: alertStudents.length ? 'pointer' : 'not-allowed',
                                opacity: alertStudents.length ? 1 : 0.5,
                                transition: 'all 0.2s ease',
                                textAlign: 'left',
                                width: '100%'
                            }}
                            className="tip-btn"
                        >
                            <span style={{ fontSize: '1.5rem' }}>📧</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, color: 'var(--color-text)' }}>Send a Check-in Message</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>A personal AI-generated message can reignite motivation</div>
                            </div>
                            <span style={{ color: 'var(--color-primary)' }}>→</span>
                        </button>

                        <button
                            onClick={() => alertStudents[0] && openGoalsModal(alertStudents[0])}
                            disabled={!alertStudents.length}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-3)',
                                padding: 'var(--space-3)',
                                background: 'var(--color-bg-tertiary)',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid transparent',
                                cursor: alertStudents.length ? 'pointer' : 'not-allowed',
                                opacity: alertStudents.length ? 1 : 0.5,
                                transition: 'all 0.2s ease',
                                textAlign: 'left',
                                width: '100%'
                            }}
                            className="tip-btn"
                        >
                            <span style={{ fontSize: '1.5rem' }}>🎯</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, color: 'var(--color-text)' }}>Set Smaller Goals</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>AI suggests achievable milestones</div>
                            </div>
                            <span style={{ color: 'var(--color-primary)' }}>→</span>
                        </button>

                        <button
                            onClick={() => alertStudents[0] && handleCelebration(alertStudents[0], 'Great effort on your learning journey!')}
                            disabled={!alertStudents.length}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-3)',
                                padding: 'var(--space-3)',
                                background: 'var(--color-bg-tertiary)',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid transparent',
                                cursor: alertStudents.length ? 'pointer' : 'not-allowed',
                                opacity: alertStudents.length ? 1 : 0.5,
                                transition: 'all 0.2s ease',
                                textAlign: 'left',
                                width: '100%'
                            }}
                            className="tip-btn"
                        >
                            <span style={{ fontSize: '1.5rem' }}>🏆</span>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, color: 'var(--color-text)' }}>Celebrate Small Wins</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Recognition boosts engagement</div>
                            </div>
                            <span style={{ color: 'var(--color-primary)' }}>→</span>
                        </button>

                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-3)',
                            padding: 'var(--space-3)',
                            background: 'var(--color-bg-tertiary)',
                            borderRadius: 'var(--radius-md)'
                        }}>
                            <span style={{ fontSize: '1.5rem' }}>🤝</span>
                            <div>
                                <div style={{ fontWeight: 500 }}>Pair with Active Students</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Peer support can help struggling learners</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );


    // Render Settings View
    const renderSettings = () => (
        <div className="teacher-dashboard">
            <div className="card animate-fade-in">
                <div className="card-header">
                    <h3 className="card-title">👤 Profile Settings</h3>
                </div>
                <div style={{ padding: 'var(--space-6)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
                        <div className="student-avatar" style={{ width: 80, height: 80, fontSize: '2rem' }}>
                            {firstName[0]?.toUpperCase()}
                        </div>
                        <div>
                            <h2 style={{ marginBottom: 4 }}>{profile?.display_name}</h2>
                            <p style={{ color: 'var(--color-text-secondary)' }}>{profile?.email}</p>
                            <span style={{
                                display: 'inline-block',
                                marginTop: 8,
                                padding: '4px 12px',
                                background: 'var(--color-primary)',
                                color: 'white',
                                borderRadius: 12,
                                fontSize: '0.8rem',
                                textTransform: 'capitalize'
                            }}>
                                {profile?.role}
                            </span>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                        <div>
                            <label className="label">Display Name</label>
                            <input type="text" className="input" value={profile?.display_name || ''} disabled style={{ width: '100%' }} />
                        </div>
                        <div>
                            <label className="label">Email Address</label>
                            <input type="email" className="input" value={profile?.email || ''} disabled style={{ width: '100%' }} />
                        </div>
                        <div>
                            <label className="label">Timezone</label>
                            <select className="input" defaultValue="UTC" style={{ width: '100%' }}>
                                <option value="UTC">UTC (Coordinated Universal Time)</option>
                                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                                <option value="America/New_York">America/New_York (EST)</option>
                                <option value="Europe/London">Europe/London (GMT)</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card animate-fade-in" style={{ marginTop: 'var(--space-4)' }}>
                <div className="card-header">
                    <h3 className="card-title">🔔 Notification Settings</h3>
                </div>
                <div style={{ padding: 'var(--space-6)' }}>
                    {savingSettings && <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)', marginBottom: 8 }}>Saving...</div>}
                    {[
                        { key: 'email_at_risk', label: 'Email alerts for at-risk students' },
                        { key: 'weekly_summary', label: 'Weekly progress summary' },
                        { key: 'milestone_notifications', label: 'Student milestone notifications' },
                        { key: 'daily_digest', label: 'Daily activity digest' }
                    ].map((setting, i) => (
                        <div key={setting.key} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 'var(--space-3) 0',
                            borderBottom: i < 3 ? '1px solid var(--color-border)' : 'none'
                        }}>
                            <span>{setting.label}</span>
                            <label className="toggle">
                                <input
                                    type="checkbox"
                                    checked={notifSettings[setting.key]}
                                    onChange={() => handleNotifToggle(setting.key)}
                                />
                                <span className="toggle-slider"></span>
                            </label>
                        </div>
                    ))}
                </div>

            </div>

            <div className="card animate-fade-in" style={{ marginTop: 'var(--space-4)', background: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                <div className="card-header">
                    <h3 className="card-title" style={{ color: '#ef4444' }}>⚠️ Danger Zone</h3>
                </div>
                <div style={{ padding: 'var(--space-6)' }}>
                    <p style={{ marginBottom: 'var(--space-4)', color: 'var(--color-text-secondary)' }}>
                        These actions are irreversible. Please proceed with caution.
                    </p>
                    <button
                        className="btn"
                        style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            color: '#ef4444',
                            border: '1px solid rgba(239, 68, 68, 0.3)'
                        }}
                        onClick={signOut}
                    >
                        🚪 Sign Out
                    </button>
                </div>
            </div>
        </div>
    );

    // Get current view title
    const getViewTitle = () => {
        switch (activeTab) {
            case 'students': return 'Manage Students';
            case 'analytics': return 'Analytics & Insights';
            case 'alerts': return 'Student Alerts';
            case 'settings': return 'Settings';
            default: return 'Dashboard Overview';
        }
    };

    const getViewSubtitle = () => {
        switch (activeTab) {
            case 'students': return 'View, add, and manage your assigned students';
            case 'analytics': return 'Track class performance and engagement metrics';
            case 'alerts': return 'Students who need your attention';
            case 'settings': return 'Manage your profile and preferences';
            default: return 'Monitor your students\' learning progress';
        }
    };

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🎓</div>
                    <span className="sidebar-logo-text">OLM</span>
                </div>

                <nav className="sidebar-nav">
                    {[
                        { id: 'dashboard', icon: '📊', label: 'Dashboard' },
                        { id: 'students', icon: '👥', label: 'Students' },
                        { id: 'analytics', icon: '📈', label: 'Analytics' },
                        { id: 'alerts', icon: '🔔', label: 'Alerts', badge: alertStudents.length > 0 ? alertStudents.length : null },
                        { id: 'settings', icon: '⚙️', label: 'Settings' }
                    ].map(item => (
                        <button
                            key={item.id}
                            className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(item.id)}
                        >
                            <span>{item.icon}</span>
                            {item.label}
                            {item.badge && (
                                <span style={{
                                    marginLeft: 'auto',
                                    background: 'var(--color-danger)',
                                    color: 'white',
                                    padding: '2px 8px',
                                    borderRadius: 10,
                                    fontSize: '0.7rem',
                                    fontWeight: 600
                                }}>
                                    {item.badge}
                                </span>
                            )}
                        </button>
                    ))}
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
                >
                    🚪 Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <div className="dashboard-header">
                    <div className="dashboard-greeting">
                        <h1 className="dashboard-title">{getViewTitle()}</h1>
                        <p className="dashboard-subtitle">{getViewSubtitle()}</p>
                    </div>
                    {activeTab === 'dashboard' && (
                        <div className="dashboard-actions">
                            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                                + Add Student
                            </button>
                        </div>
                    )}
                </div>

                {error && (
                    <div style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#ef4444',
                        padding: 'var(--space-4)',
                        borderRadius: 'var(--radius-lg)',
                        marginBottom: 'var(--space-4)'
                    }}>
                        {error}
                    </div>
                )}

                {/* Render active view */}
                {activeTab === 'dashboard' && renderDashboard()}
                {activeTab === 'students' && renderStudents()}
                {activeTab === 'analytics' && renderAnalytics()}
                {activeTab === 'alerts' && renderAlerts()}
                {activeTab === 'settings' && renderSettings()}
            </main>

            {/* Add Student Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Add Student</h2>
                            <button className="btn btn-ghost" onClick={() => setShowAddModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            {availableStudents.length > 0 ? (
                                <>
                                    <label className="label">Select a Student</label>
                                    <select
                                        className="input"
                                        value={selectedStudentId}
                                        onChange={(e) => setSelectedStudentId(e.target.value)}
                                        style={{ width: '100%', marginBottom: 'var(--space-4)' }}
                                    >
                                        <option value="">-- Choose a student --</option>
                                        {availableStudents.map(student => (
                                            <option key={student.id} value={student.id}>
                                                {student.display_name} ({student.email})
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        className="btn btn-primary"
                                        onClick={handleAddStudent}
                                        disabled={!selectedStudentId || addingStudent}
                                        style={{ width: '100%' }}
                                    >
                                        {addingStudent ? 'Adding...' : 'Add Student'}
                                    </button>
                                </>
                            ) : (
                                <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                                    No students available. All students are already assigned or no student accounts exist yet.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .students-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                    gap: var(--space-4);
                }
                .student-card {
                    background: var(--color-bg-tertiary);
                    border: 1px solid var(--color-border);
                    border-radius: var(--radius-lg);
                    padding: var(--space-4);
                    transition: all 0.2s ease;
                }
                .student-card:hover {
                    border-color: var(--color-primary);
                    box-shadow: 0 4px 20px rgba(99, 102, 241, 0.15);
                    transform: translateY(-2px);
                }
                .student-card-header {
                    display: flex;
                    align-items: center;
                    gap: var(--space-3);
                    margin-bottom: var(--space-3);
                }
                .student-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light));
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: 700;
                    font-size: 1.25rem;
                }
                .student-name {
                    font-weight: 600;
                    color: var(--color-text);
                }
                .student-email {
                    font-size: 0.85rem;
                    color: var(--color-text-secondary);
                }
                .student-stats {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: var(--space-2);
                    text-align: center;
                    padding: var(--space-3);
                    background: var(--color-bg-secondary);
                    border-radius: var(--radius-md);
                }
                .student-stat-value {
                    font-size: 1.25rem;
                    font-weight: 700;
                }
                .student-stat-label {
                    font-size: 0.75rem;
                    color: var(--color-text-secondary);
                }
                .risk-badge {
                    display: inline-block;
                    padding: 4px 10px;
                    border-radius: 12px;
                    font-size: 0.7rem;
                    font-weight: 600;
                    text-transform: uppercase;
                }
                .risk-badge.low {
                    background: rgba(34, 197, 94, 0.2);
                    color: #22c55e;
                }
                .risk-badge.medium {
                    background: rgba(245, 158, 11, 0.2);
                    color: #f59e0b;
                }
                .risk-badge.high {
                    background: rgba(239, 68, 68, 0.2);
                    color: #ef4444;
                }
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    backdrop-filter: blur(4px);
                }
                .modal-content {
                    background: var(--color-bg-secondary);
                    border: 1px solid var(--color-border);
                    border-radius: var(--radius-xl);
                    width: 100%;
                    max-width: 450px;
                    max-height: 80vh;
                    overflow: auto;
                }
                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: var(--space-4) var(--space-6);
                    border-bottom: 1px solid var(--color-border);
                }
                .modal-header h2 {
                    font-size: 1.25rem;
                    font-weight: 600;
                }
                .modal-body {
                    padding: var(--space-6);
                }
                .toggle {
                    position: relative;
                    display: inline-block;
                    width: 48px;
                    height: 26px;
                }
                .toggle input {
                    opacity: 0;
                    width: 0;
                    height: 0;
                }
                .toggle-slider {
                    position: absolute;
                    cursor: pointer;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: var(--color-bg-tertiary);
                    transition: 0.3s;
                    border-radius: 26px;
                }
                .toggle-slider:before {
                    position: absolute;
                    content: "";
                    height: 20px;
                    width: 20px;
                    left: 3px;
                    bottom: 3px;
                    background-color: white;
                    transition: 0.3s;
                    border-radius: 50%;
                }
                .toggle input:checked + .toggle-slider {
                    background-color: var(--color-primary);
                }
                .toggle input:checked + .toggle-slider:before {
                    transform: translateX(22px);
                }
                .label {
                    display: block;
                    margin-bottom: var(--space-2);
                    font-weight: 500;
                    color: var(--color-text-secondary);
                    font-size: 0.85rem;
                }
                .input {
                    padding: var(--space-3) var(--space-4);
                    background: var(--color-bg-tertiary);
                    border: 1px solid var(--color-border);
                    border-radius: var(--radius-md);
                    color: var(--color-text);
                    font-size: 1rem;
                    transition: all 0.2s ease;
                }
                .input:focus {
                    outline: none;
                    border-color: var(--color-primary);
                    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fadeIn 0.3s ease forwards;
                }
                .animate-slide-up {
                    animation: slideUp 0.4s ease forwards;
                }
            `}</style>

            {/* Message Modal */}
            {showMessageModal && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.7)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div style={{
                        background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-xl)',
                        padding: 'var(--space-6)', width: '100%', maxWidth: 500, animation: 'fadeIn 0.2s ease'
                    }}>
                        <h3 style={{ marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            📧 Send Check-in Message
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                            To: <strong>{selectedStudent?.profile?.display_name}</strong>
                        </p>
                        {loadingAI ? (
                            <div style={{ textAlign: 'center', padding: 20 }}>
                                <div className="spinner" style={{ margin: '0 auto' }}></div>
                                <p style={{ marginTop: 12, color: 'var(--color-text-secondary)' }}>AI generating message...</p>
                            </div>
                        ) : (
                            <textarea
                                value={aiMessage}
                                onChange={(e) => setAiMessage(e.target.value)}
                                style={{
                                    width: '100%', minHeight: 120, padding: 'var(--space-3)',
                                    background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-md)', color: 'var(--color-text)', resize: 'vertical'
                                }}
                            />
                        )}
                        {actionSuccess && <div style={{ color: '#22c55e', marginTop: 12, textAlign: 'center' }}>{actionSuccess}</div>}
                        <div style={{ display: 'flex', gap: 12, marginTop: 'var(--space-4)' }}>
                            <button onClick={() => setShowMessageModal(false)} className="btn" style={{ flex: 1, background: 'var(--color-bg-tertiary)' }}>Cancel</button>
                            <button onClick={handleSendMessage} className="btn btn-primary" disabled={sendingAction || loadingAI} style={{ flex: 1 }}>
                                {sendingAction ? 'Sending...' : '✉️ Send Message'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Goals Modal */}
            {showGoalsModal && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.7)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div style={{
                        background: 'var(--color-bg-secondary)', borderRadius: 'var(--radius-xl)',
                        padding: 'var(--space-6)', width: '100%', maxWidth: 500, animation: 'fadeIn 0.2s ease'
                    }}>
                        <h3 style={{ marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            🎯 Set Learning Goals
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                            For: <strong>{selectedStudent?.profile?.display_name}</strong>
                        </p>
                        {loadingAI ? (
                            <div style={{ textAlign: 'center', padding: 20 }}>
                                <div className="spinner" style={{ margin: '0 auto' }}></div>
                                <p style={{ marginTop: 12, color: 'var(--color-text-secondary)' }}>AI suggesting goals...</p>
                            </div>
                        ) : (
                            <textarea
                                value={aiGoals}
                                onChange={(e) => setAiGoals(e.target.value)}
                                placeholder="One goal per line..."
                                style={{
                                    width: '100%', minHeight: 150, padding: 'var(--space-3)',
                                    background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-md)', color: 'var(--color-text)', resize: 'vertical'
                                }}
                            />
                        )}
                        {actionSuccess && <div style={{ color: '#22c55e', marginTop: 12, textAlign: 'center' }}>{actionSuccess}</div>}
                        <div style={{ display: 'flex', gap: 12, marginTop: 'var(--space-4)' }}>
                            <button onClick={() => setShowGoalsModal(false)} className="btn" style={{ flex: 1, background: 'var(--color-bg-tertiary)' }}>Cancel</button>
                            <button onClick={handleSendGoals} className="btn btn-primary" disabled={sendingAction || loadingAI} style={{ flex: 1 }}>
                                {sendingAction ? 'Setting...' : '🎯 Set Goals'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

}

export default TeacherDashboard;
