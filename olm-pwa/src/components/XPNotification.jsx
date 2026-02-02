// =====================================================
// XP NOTIFICATION COMPONENT
// Shows real-time XP earned notifications with animation
// =====================================================

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from './auth/AuthProvider';

function XPNotification() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);

    const addNotification = useCallback((xpAmount, reason = 'Learning') => {
        const id = Date.now();
        setNotifications(prev => [...prev, { id, xpAmount, reason }]);

        // Remove after animation
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 3000);
    }, []);

    useEffect(() => {
        if (!user?.id) return;

        // Subscribe to real-time XP updates from the points table
        const channel = supabase
            .channel(`xp_updates:${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'points',
                    filter: `user_id=eq.${user.id}`
                },
                (payload) => {
                    const oldXP = payload.old?.xp_total || 0;
                    const newXP = payload.new?.xp_total || 0;
                    const xpGained = newXP - oldXP;

                    if (xpGained > 0) {
                        addNotification(xpGained, 'Study Session');
                    }
                }
            )
            .subscribe();

        return () => channel.unsubscribe();
    }, [user?.id, addNotification]);

    // Listen for extension messages
    useEffect(() => {
        const handleExtensionMessage = (event) => {
            if (event.data?.type === 'OLM_XP_EARNED' && event.data?.xp > 0) {
                addNotification(event.data.xp, event.data.reason || 'Learning');
            }
        };

        window.addEventListener('message', handleExtensionMessage);
        return () => window.removeEventListener('message', handleExtensionMessage);
    }, [addNotification]);

    if (notifications.length === 0) return null;

    return (
        <div className="xp-notification-container">
            {notifications.map((notif) => (
                <div key={notif.id} className="xp-notification">
                    <div className="xp-notification-icon">⚡</div>
                    <div className="xp-notification-content">
                        <div className="xp-notification-amount">+{notif.xpAmount} XP</div>
                        <div className="xp-notification-reason">{notif.reason}</div>
                    </div>
                </div>
            ))}

            <style>{`
                .xp-notification-container {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 9999;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    pointer-events: none;
                }

                .xp-notification {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 20px;
                    background: linear-gradient(135deg, rgba(16, 185, 129, 0.95), rgba(139, 92, 246, 0.95));
                    border-radius: 12px;
                    box-shadow: 0 10px 40px rgba(16, 185, 129, 0.5),
                                0 0 20px rgba(139, 92, 246, 0.3);
                    animation: xp-slide-in 0.4s ease-out, xp-glow 1.5s ease-in-out 0.4s, xp-slide-out 0.3s ease-in 2.7s forwards;
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }

                .xp-notification-icon {
                    font-size: 1.5rem;
                    animation: xp-pulse 0.5s ease-in-out infinite alternate;
                }

                .xp-notification-content {
                    color: white;
                }

                .xp-notification-amount {
                    font-size: 1.25rem;
                    font-weight: 700;
                    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
                }

                .xp-notification-reason {
                    font-size: 0.75rem;
                    opacity: 0.9;
                }

                @keyframes xp-slide-in {
                    from {
                        transform: translateX(100px) scale(0.8);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0) scale(1);
                        opacity: 1;
                    }
                }

                @keyframes xp-slide-out {
                    to {
                        transform: translateX(100px) scale(0.8);
                        opacity: 0;
                    }
                }

                @keyframes xp-glow {
                    0%, 100% {
                        box-shadow: 0 10px 40px rgba(139, 92, 246, 0.5),
                                    0 0 20px rgba(139, 92, 246, 0.3);
                    }
                    50% {
                        box-shadow: 0 10px 60px rgba(139, 92, 246, 0.7),
                                    0 0 40px rgba(139, 92, 246, 0.5);
                    }
                }

                @keyframes xp-pulse {
                    from { transform: scale(1); }
                    to { transform: scale(1.2); }
                }
            `}</style>
        </div>
    );
}

export default XPNotification;
