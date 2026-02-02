// =====================================================
// MESSAGE CENTER COMPONENT
// Inbox for student messages, goals, and notifications
// =====================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './auth/AuthProvider';
import {
    getNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    getTeacherMessages,
    markMessageRead,
    getActiveGoals,
    completeGoal,
    subscribeToNotifications
} from '../services/notificationService';

function MessageCenter({ onClose }) {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('notifications');
    const [notifications, setNotifications] = useState([]);
    const [messages, setMessages] = useState([]);
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);

    // Load data
    const loadData = useCallback(async () => {
        if (!user?.id) return;

        setLoading(true);
        try {
            const [notifs, msgs, gls, count] = await Promise.all([
                getNotifications(user.id, 50),
                getTeacherMessages(user.id, 30),
                getActiveGoals(user.id),
                getUnreadCount(user.id)
            ]);

            setNotifications(notifs);
            setMessages(msgs);
            setGoals(gls);
            setUnreadCount(count);
        } catch (error) {
            console.error('Error loading messages:', error);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        loadData();

        // Subscribe to real-time notifications
        if (user?.id) {
            const channel = subscribeToNotifications(user.id, (newNotif) => {
                setNotifications(prev => [newNotif, ...prev]);
                setUnreadCount(prev => prev + 1);
            });

            return () => channel.unsubscribe();
        }
    }, [user?.id, loadData]);

    const handleMarkRead = async (notifId) => {
        await markNotificationRead(notifId);
        setNotifications(prev =>
            prev.map(n => n.id === notifId ? { ...n, is_read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    const handleMarkAllRead = async () => {
        await markAllNotificationsRead(user.id);
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
    };

    const handleMessageRead = async (msgId) => {
        await markMessageRead(msgId);
        setMessages(prev =>
            prev.map(m => m.id === msgId ? { ...m, read_at: new Date().toISOString() } : m)
        );
    };

    const handleCompleteGoal = async (goalId) => {
        await completeGoal(goalId);
        setGoals(prev => prev.filter(g => g.id !== goalId));
    };

    const getNotificationIcon = (type) => {
        const icons = {
            message: '📧',
            celebration: '🎉',
            goal: '🎯',
            achievement: '🏆',
            streak: '🔥',
            level_up: '⬆️',
            reminder: '⏰'
        };
        return icons[type] || '📬';
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="message-center-overlay" onClick={onClose}>
            <div className="message-center" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="message-center-header">
                    <h2>📬 Message Center</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                {/* Tabs */}
                <div className="message-tabs">
                    <button
                        className={`tab ${activeTab === 'notifications' ? 'active' : ''}`}
                        onClick={() => setActiveTab('notifications')}
                    >
                        🔔 Notifications
                        {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
                    </button>
                    <button
                        className={`tab ${activeTab === 'messages' ? 'active' : ''}`}
                        onClick={() => setActiveTab('messages')}
                    >
                        📧 Messages
                    </button>
                    <button
                        className={`tab ${activeTab === 'goals' ? 'active' : ''}`}
                        onClick={() => setActiveTab('goals')}
                    >
                        🎯 Goals
                        {goals.length > 0 && <span className="badge">{goals.length}</span>}
                    </button>
                </div>

                {/* Content */}
                <div className="message-content">
                    {loading ? (
                        <div className="loading-state">
                            <div className="spinner"></div>
                            <p>Loading...</p>
                        </div>
                    ) : activeTab === 'notifications' ? (
                        <div className="notifications-list">
                            {unreadCount > 0 && (
                                <button className="mark-all-btn" onClick={handleMarkAllRead}>
                                    ✓ Mark all as read
                                </button>
                            )}
                            {notifications.length > 0 ? (
                                notifications.map(notif => (
                                    <div
                                        key={notif.id}
                                        className={`notification-item ${!notif.is_read ? 'unread' : ''}`}
                                        onClick={() => !notif.is_read && handleMarkRead(notif.id)}
                                    >
                                        <div className="notification-icon">
                                            {getNotificationIcon(notif.type)}
                                        </div>
                                        <div className="notification-content">
                                            <div className="notification-title">{notif.title}</div>
                                            <div className="notification-message">{notif.message}</div>
                                            <div className="notification-time">{formatTime(notif.created_at)}</div>
                                        </div>
                                        {!notif.is_read && <div className="unread-dot"></div>}
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <span className="empty-icon">🔔</span>
                                    <p>No notifications yet</p>
                                </div>
                            )}
                        </div>
                    ) : activeTab === 'messages' ? (
                        <div className="messages-list">
                            {messages.length > 0 ? (
                                messages.map(msg => (
                                    <div
                                        key={msg.id}
                                        className={`message-item ${!msg.read_at ? 'unread' : ''}`}
                                        onClick={() => !msg.read_at && handleMessageRead(msg.id)}
                                    >
                                        <div className="message-avatar">
                                            {msg.teacher?.display_name?.[0]?.toUpperCase() || 'T'}
                                        </div>
                                        <div className="message-content">
                                            <div className="message-header">
                                                <span className="message-from">
                                                    {msg.teacher?.display_name || 'Teacher'}
                                                </span>
                                                <span className={`message-type ${msg.type}`}>
                                                    {msg.type === 'celebration' ? '🎉' :
                                                        msg.type === 'reminder' ? '⏰' : '📧'}
                                                    {msg.type.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <div className="message-text">{msg.message}</div>
                                            <div className="message-time">{formatTime(msg.created_at)}</div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <span className="empty-icon">📧</span>
                                    <p>No messages from teachers yet</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="goals-list">
                            {goals.length > 0 ? (
                                goals.map(goal => (
                                    <div key={goal.id} className="goal-item">
                                        <div className="goal-header">
                                            <span className="goal-from">
                                                From: {goal.teacher?.display_name || 'Teacher'}
                                            </span>
                                            <span className="goal-date">{formatTime(goal.created_at)}</span>
                                        </div>
                                        <div className="goal-list">
                                            {(goal.goals || []).map((g, i) => (
                                                <div key={i} className="goal-task">
                                                    <span className="goal-number">{i + 1}.</span>
                                                    <span className="goal-text">{g}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <button
                                            className="complete-goal-btn"
                                            onClick={() => handleCompleteGoal(goal.id)}
                                        >
                                            ✓ Mark as Complete
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <span className="empty-icon">🎯</span>
                                    <p>No active goals set by teachers</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <style>{`
                    .message-center-overlay {
                        position: fixed;
                        inset: 0;
                        background: rgba(0, 0, 0, 0.6);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 1000;
                        backdrop-filter: blur(4px);
                        animation: fadeIn 0.2s ease;
                    }

                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }

                    .message-center {
                        background: var(--color-surface);
                        border: 1px solid var(--color-border);
                        border-radius: var(--radius-xl);
                        width: 90%;
                        max-width: 600px;
                        max-height: 80vh;
                        display: flex;
                        flex-direction: column;
                        animation: slideUp 0.3s ease;
                        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    }

                    @keyframes slideUp {
                        from { transform: translateY(20px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }

                    .message-center-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        padding: var(--space-4) var(--space-5);
                        border-bottom: 1px solid var(--color-border);
                    }

                    .message-center-header h2 {
                        margin: 0;
                        font-size: 1.25rem;
                    }

                    .close-btn {
                        background: none;
                        border: none;
                        font-size: 1.25rem;
                        color: var(--color-text-secondary);
                        cursor: pointer;
                        padding: 4px 8px;
                        border-radius: var(--radius-md);
                        transition: all 0.2s;
                    }

                    .close-btn:hover {
                        background: var(--color-bg-tertiary);
                        color: var(--color-text);
                    }

                    .message-tabs {
                        display: flex;
                        gap: var(--space-2);
                        padding: var(--space-3) var(--space-4);
                        border-bottom: 1px solid var(--color-border);
                        background: var(--color-bg-secondary);
                    }

                    .tab {
                        flex: 1;
                        padding: var(--space-2) var(--space-3);
                        border: none;
                        background: transparent;
                        color: var(--color-text-secondary);
                        font-size: 0.875rem;
                        font-weight: 500;
                        border-radius: var(--radius-md);
                        cursor: pointer;
                        transition: all 0.2s;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: var(--space-2);
                    }

                    .tab:hover {
                        background: var(--color-bg-tertiary);
                    }

                    .tab.active {
                        background: var(--color-primary);
                        color: white;
                    }

                    .tab .badge {
                        background: #ef4444;
                        color: white;
                        padding: 2px 6px;
                        border-radius: 10px;
                        font-size: 0.7rem;
                        font-weight: 600;
                    }

                    .tab.active .badge {
                        background: rgba(255, 255, 255, 0.3);
                    }

                    .message-content {
                        flex: 1;
                        overflow-y: auto;
                        padding: var(--space-3);
                    }

                    .loading-state, .empty-state {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        padding: var(--space-8);
                        color: var(--color-text-secondary);
                    }

                    .empty-icon {
                        font-size: 3rem;
                        margin-bottom: var(--space-3);
                        opacity: 0.5;
                    }

                    .mark-all-btn {
                        display: block;
                        width: 100%;
                        padding: var(--space-2);
                        margin-bottom: var(--space-3);
                        background: rgba(99, 102, 241, 0.1);
                        border: 1px solid rgba(99, 102, 241, 0.2);
                        border-radius: var(--radius-md);
                        color: var(--color-primary);
                        font-size: 0.875rem;
                        cursor: pointer;
                        transition: all 0.2s;
                    }

                    .mark-all-btn:hover {
                        background: rgba(99, 102, 241, 0.2);
                    }

                    .notification-item, .message-item {
                        display: flex;
                        gap: var(--space-3);
                        padding: var(--space-3);
                        border-radius: var(--radius-lg);
                        margin-bottom: var(--space-2);
                        background: var(--color-bg-secondary);
                        cursor: pointer;
                        transition: all 0.2s;
                        position: relative;
                    }

                    .notification-item:hover, .message-item:hover {
                        background: var(--color-bg-tertiary);
                    }

                    .notification-item.unread, .message-item.unread {
                        background: rgba(99, 102, 241, 0.1);
                        border-left: 3px solid var(--color-primary);
                    }

                    .notification-icon {
                        font-size: 1.5rem;
                        width: 40px;
                        height: 40px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        background: var(--color-bg-tertiary);
                        border-radius: var(--radius-full);
                    }

                    .notification-content, .message-content {
                        flex: 1;
                        min-width: 0;
                    }

                    .notification-title {
                        font-weight: 600;
                        font-size: 0.9rem;
                        margin-bottom: 2px;
                    }

                    .notification-message, .message-text {
                        color: var(--color-text-secondary);
                        font-size: 0.85rem;
                        line-height: 1.4;
                        margin-bottom: 4px;
                    }

                    .notification-time, .message-time {
                        font-size: 0.75rem;
                        color: var(--color-text-tertiary);
                    }

                    .unread-dot {
                        width: 8px;
                        height: 8px;
                        background: var(--color-primary);
                        border-radius: 50%;
                        position: absolute;
                        right: 12px;
                        top: 12px;
                    }

                    .message-avatar {
                        width: 44px;
                        height: 44px;
                        border-radius: 50%;
                        background: linear-gradient(135deg, var(--color-primary), var(--color-secondary, #8b5cf6));
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: 600;
                        font-size: 1.1rem;
                    }

                    .message-header {
                        display: flex;
                        align-items: center;
                        gap: var(--space-2);
                        margin-bottom: 4px;
                    }

                    .message-from {
                        font-weight: 600;
                        font-size: 0.9rem;
                    }

                    .message-type {
                        font-size: 0.7rem;
                        padding: 2px 8px;
                        border-radius: 10px;
                        background: var(--color-bg-tertiary);
                        text-transform: capitalize;
                    }

                    .message-type.celebration {
                        background: rgba(245, 158, 11, 0.2);
                        color: #f59e0b;
                    }

                    .goal-item {
                        background: var(--color-bg-secondary);
                        border-radius: var(--radius-lg);
                        padding: var(--space-4);
                        margin-bottom: var(--space-3);
                        border: 1px solid var(--color-border);
                    }

                    .goal-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: var(--space-3);
                        padding-bottom: var(--space-2);
                        border-bottom: 1px solid var(--color-border);
                    }

                    .goal-from {
                        font-weight: 500;
                        font-size: 0.9rem;
                    }

                    .goal-date {
                        font-size: 0.75rem;
                        color: var(--color-text-secondary);
                    }

                    .goal-list {
                        display: flex;
                        flex-direction: column;
                        gap: var(--space-2);
                        margin-bottom: var(--space-4);
                    }

                    .goal-task {
                        display: flex;
                        gap: var(--space-2);
                        padding: var(--space-2);
                        background: var(--color-bg-tertiary);
                        border-radius: var(--radius-md);
                    }

                    .goal-number {
                        font-weight: 600;
                        color: var(--color-primary);
                    }

                    .complete-goal-btn {
                        width: 100%;
                        padding: var(--space-2) var(--space-3);
                        background: linear-gradient(135deg, #22c55e, #16a34a);
                        border: none;
                        border-radius: var(--radius-md);
                        color: white;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                    }

                    .complete-goal-btn:hover {
                        transform: translateY(-1px);
                        box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
                    }
                `}</style>
            </div>
        </div>
    );
}

export default MessageCenter;
