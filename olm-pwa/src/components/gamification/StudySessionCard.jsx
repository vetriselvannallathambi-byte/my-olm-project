// =====================================================
// STUDY SESSION CARD COMPONENT
// Control study sessions from the PWA dashboard
// =====================================================

import { useState, useEffect, useCallback } from 'react';
import {
    startStudySession,
    endStudySession,
    getSessionStatus,
    isExtensionInstalled,
    notifyExtensionAuthChange
} from '../../services/extensionBridge';
import { syncActivity, getSession } from '../../services/supabase';
import { useAuth } from '../auth/AuthProvider';

function StudySessionCard() {
    const { user } = useAuth();
    const [sessionState, setSessionState] = useState({
        isConnected: false,
        isSessionActive: false,
        session: null,
        blockedCount: 0
    });
    const [loading, setLoading] = useState(false);
    const [extensionInstalled, setExtensionInstalled] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0);

    // Check extension connection
    const checkConnection = useCallback(async () => {
        const installed = await isExtensionInstalled();
        setExtensionInstalled(installed);

        if (installed) {
            const status = await getSessionStatus();
            setSessionState(status);

            if (status.isSessionActive && status.session?.startTime) {
                const elapsed = Math.floor((Date.now() - status.session.startTime) / 1000);
                setElapsedTime(elapsed);
            }
        }
    }, []);

    // Force sync auth to extension on mount to ensure separate window has token
    useEffect(() => {
        if (user?.id) {
            getSession().then(session => {
                if (session) {
                    notifyExtensionAuthChange('SIGNED_IN', session, user);
                }
            });
        }
    }, [user]);

    // Initial check and periodic refresh
    useEffect(() => {
        checkConnection();
        const interval = setInterval(checkConnection, 5000);
        return () => clearInterval(interval);
    }, [checkConnection]);

    // Timer for active session
    useEffect(() => {
        let timer;
        if (sessionState.isSessionActive) {
            timer = setInterval(() => {
                setElapsedTime(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [sessionState.isSessionActive]);

    const [error, setError] = useState(null);

    const handleStartSession = async () => {
        setLoading(true);
        setError(null);
        const result = await startStudySession();
        if (result.success) {
            setSessionState(prev => ({
                ...prev,
                isSessionActive: true,
                session: result.session
            }));
            setElapsedTime(0);
        } else {
            setError(result.error || 'Failed to start session');
            if (result.error === 'EXTENSION_CONTEXT_INVALIDATED') {
                setExtensionInstalled(false);
            }
        }
        setLoading(false);
    };

    const handleEndSession = async () => {
        setLoading(true);
        setError(null);

        // Save current elapsed time for syncing
        const sessionDuration = elapsedTime;

        const result = await endStudySession();
        if (result.success) {
            // Also sync directly to Supabase to ensure XP is saved
            if (user?.id && sessionDuration > 0) {
                try {
                    await syncActivity(user.id, 'study_session', sessionDuration, window.location.href, 'Focus Session');
                    console.log('✅ Activity synced directly to database');
                } catch (syncErr) {
                    console.warn('Direct sync failed, extension should have synced:', syncErr);
                }
            }

            setSessionState(prev => ({
                ...prev,
                isSessionActive: false,
                session: null
            }));
            setElapsedTime(0);
        } else {
            setError(result.error || 'Failed to end session');
        }
        setLoading(false);
    };

    const formatTime = (seconds) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Styles
    const cardStyle = {
        background: sessionState.isSessionActive
            ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.1))'
            : 'var(--color-surface)',
        border: sessionState.isSessionActive
            ? '2px solid var(--color-primary)'
            : '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        padding: 'var(--space-5)',
        marginBottom: 'var(--space-4)',
        transition: 'all 0.3s ease'
    };

    const timerStyle = {
        fontSize: '2.5rem',
        fontWeight: '700',
        fontFamily: 'monospace',
        color: sessionState.isSessionActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
        textAlign: 'center',
        margin: 'var(--space-3) 0'
    };

    const statusDotStyle = {
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        display: 'inline-block',
        marginRight: 'var(--space-2)',
        animation: sessionState.isSessionActive ? 'pulse 2s infinite' : 'none'
    };

    const buttonStyle = {
        width: '100%',
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-lg)',
        border: 'none',
        fontSize: '1rem',
        fontWeight: '600',
        cursor: loading ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s ease',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-2)'
    };

    const startButtonStyle = {
        ...buttonStyle,
        background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark, #4f46e5))',
        color: 'white',
        boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)'
    };

    const stopButtonStyle = {
        ...buttonStyle,
        background: 'linear-gradient(135deg, #ef4444, #dc2626)',
        color: 'white',
        boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
    };

    if (!extensionInstalled) {
        return (
            <div style={{
                ...cardStyle,
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px dashed #f59e0b'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <span style={{ fontSize: '1.5rem' }}>🔌</span>
                    <div>
                        <div style={{ fontWeight: '600', color: '#f59e0b' }}>Extension Not Connected</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                            Install the OLM browser extension to enable focus mode
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={cardStyle}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{
                        ...statusDotStyle,
                        background: sessionState.isSessionActive ? '#22c55e' : '#94a3b8'
                    }}></span>
                    <span style={{ fontWeight: '600' }}>
                        {sessionState.isSessionActive ? 'Focus Mode Active' : 'Focus Mode'}
                    </span>
                </div>
                {sessionState.blockedCount > 0 && (
                    <span style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        color: '#ef4444',
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.8rem',
                        fontWeight: '500'
                    }}>
                        🚫 {sessionState.blockedCount} sites blocked
                    </span>
                )}
            </div>

            {/* Timer */}
            <div style={timerStyle}>
                {formatTime(elapsedTime)}
            </div>

            {/* Status Text */}
            <div style={{
                textAlign: 'center',
                color: 'var(--color-text-secondary)',
                fontSize: '0.9rem',
                marginBottom: 'var(--space-4)'
            }}>
                {sessionState.isSessionActive
                    ? '🎯 Distracting sites are blocked. Stay focused!'
                    : '💡 Start a session to block distracting sites'}
            </div>

            {/* Error Message */}
            {error && (
                <div style={{
                    padding: 'var(--space-3)',
                    background: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: 'var(--space-3)',
                    fontSize: '0.9rem',
                    textAlign: 'center'
                }}>
                    ⚠️ {error === 'EXTENSION_CONTEXT_INVALIDATED' ? 'Extension updated. Please reload the page.' : error}
                </div>
            )}

            {/* Action Button */}
            {sessionState.isSessionActive ? (
                <button
                    style={stopButtonStyle}
                    onClick={handleEndSession}
                    disabled={loading}
                >
                    {loading ? '⏳ Stopping...' : '⏹️ End Session'}
                </button>
            ) : (
                <button
                    style={startButtonStyle}
                    onClick={handleStartSession}
                    disabled={loading}
                >
                    {loading ? '⏳ Starting...' : '▶️ Start Focus Session'}
                </button>
            )}

            {/* Session Stats */}
            {sessionState.session?.totalXP > 0 && (
                <div style={{
                    marginTop: 'var(--space-4)',
                    padding: 'var(--space-3)',
                    background: 'rgba(99, 102, 241, 0.1)',
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    justifyContent: 'space-around',
                    textAlign: 'center'
                }}>
                    <div>
                        <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--color-primary)' }}>
                            +{sessionState.session.totalXP}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>XP Earned</div>
                    </div>
                </div>
            )}

            {/* Pulse animation */}
            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; transform: scale(1); }
                    50% { opacity: 0.6; transform: scale(1.1); }
                }
            `}</style>
        </div>
    );
}

export default StudySessionCard;
