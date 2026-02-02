// =====================================================
// SETTINGS VIEW COMPONENT
// User profile settings with theme, notifications, and preferences
// =====================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { updateProfile } from '../../../services/supabase';
import { useTheme, ThemeToggle } from '../../../contexts/ThemeContext';

function SettingsView() {
    const { user, profile } = useAuth();
    const { theme } = useTheme();
    const [displayName, setDisplayName] = useState(profile?.display_name || '');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    // Settings state
    const [settings, setSettings] = useState({
        notifications: true,
        soundEffects: true,
        weeklyReports: true,
        dailyGoalMinutes: 30,
        focusSessionDuration: 25,
        breakDuration: 5,
        autoStartBreaks: false,
        showXPAnimations: true,
        compactMode: false
    });

    // Load settings from localStorage
    useEffect(() => {
        const savedSettings = localStorage.getItem('olm-settings');
        if (savedSettings) {
            setSettings(prev => ({ ...prev, ...JSON.parse(savedSettings) }));
        }
    }, []);

    // Save settings to localStorage
    const updateSetting = (key, value) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        localStorage.setItem('olm-settings', JSON.stringify(newSettings));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            await updateProfile(user.id, {
                display_name: displayName,
                updated_at: new Date()
            });
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (err) {
            setMessage({ type: 'error', text: err.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="view-container animate-fade-in">
            <div className="view-header">
                <h2>⚙️ Settings</h2>
                <p className="text-secondary">Customize your learning experience</p>
            </div>

            {/* Appearance Section */}
            <div className="settings-card glass-card">
                <div className="settings-section-header">
                    <span className="settings-icon">🎨</span>
                    <h3>Appearance</h3>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Theme</label>
                        <span className="setting-description">Choose your preferred color scheme</span>
                    </div>
                    <ThemeToggle />
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Compact Mode</label>
                        <span className="setting-description">Use smaller spacing and fonts</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.compactMode}
                            onChange={(e) => updateSetting('compactMode', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>XP Animations</label>
                        <span className="setting-description">Show animations when earning XP</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.showXPAnimations}
                            onChange={(e) => updateSetting('showXPAnimations', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
            </div>

            {/* Focus Session Settings */}
            <div className="settings-card glass-card">
                <div className="settings-section-header">
                    <span className="settings-icon">🎯</span>
                    <h3>Focus Sessions</h3>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Daily Goal (minutes)</label>
                        <span className="setting-description">Your target learning time per day</span>
                    </div>
                    <div className="setting-input-group">
                        <input
                            type="number"
                            min="5"
                            max="480"
                            value={settings.dailyGoalMinutes}
                            onChange={(e) => updateSetting('dailyGoalMinutes', parseInt(e.target.value))}
                            className="setting-number-input"
                        />
                        <span className="input-suffix">min</span>
                    </div>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Focus Duration</label>
                        <span className="setting-description">Length of each focus session</span>
                    </div>
                    <div className="setting-input-group">
                        <input
                            type="number"
                            min="5"
                            max="120"
                            value={settings.focusSessionDuration}
                            onChange={(e) => updateSetting('focusSessionDuration', parseInt(e.target.value))}
                            className="setting-number-input"
                        />
                        <span className="input-suffix">min</span>
                    </div>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Break Duration</label>
                        <span className="setting-description">Rest time between sessions</span>
                    </div>
                    <div className="setting-input-group">
                        <input
                            type="number"
                            min="1"
                            max="30"
                            value={settings.breakDuration}
                            onChange={(e) => updateSetting('breakDuration', parseInt(e.target.value))}
                            className="setting-number-input"
                        />
                        <span className="input-suffix">min</span>
                    </div>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Auto-start Breaks</label>
                        <span className="setting-description">Automatically begin breaks after focus sessions</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.autoStartBreaks}
                            onChange={(e) => updateSetting('autoStartBreaks', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
            </div>

            {/* Notifications */}
            <div className="settings-card glass-card">
                <div className="settings-section-header">
                    <span className="settings-icon">🔔</span>
                    <h3>Notifications</h3>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Push Notifications</label>
                        <span className="setting-description">Receive browser notifications</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.notifications}
                            onChange={(e) => updateSetting('notifications', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Sound Effects</label>
                        <span className="setting-description">Play sounds for achievements and alerts</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.soundEffects}
                            onChange={(e) => updateSetting('soundEffects', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
                <div className="setting-row">
                    <div className="setting-info">
                        <label>Weekly Reports</label>
                        <span className="setting-description">Receive weekly learning summaries via email</span>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={settings.weeklyReports}
                            onChange={(e) => updateSetting('weeklyReports', e.target.checked)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
            </div>

            {/* Profile Information */}
            <div className="settings-card glass-card">
                <div className="settings-section-header">
                    <span className="settings-icon">👤</span>
                    <h3>Profile Information</h3>
                </div>

                <form onSubmit={handleSave} className="settings-form">
                    <div className="setting-row vertical">
                        <label>Email Address</label>
                        <input
                            type="email"
                            value={user?.email || ''}
                            disabled
                            className="input-disabled"
                        />
                        <span className="helper-text">Email cannot be changed</span>
                    </div>

                    <div className="setting-row vertical">
                        <label>Display Name</label>
                        <input
                            type="text"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Enter your name"
                            className="setting-text-input"
                        />
                    </div>

                    {message.text && (
                        <div className={`message ${message.type}`}>
                            {message.type === 'success' ? '✓' : '✕'} {message.text}
                        </div>
                    )}

                    <div className="form-actions">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading || displayName === profile?.display_name}
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Danger Zone */}
            <div className="settings-card glass-card danger-zone">
                <div className="settings-section-header">
                    <span className="settings-icon">⚠️</span>
                    <h3>Danger Zone</h3>
                </div>
                <p className="danger-text">These actions cannot be undone.</p>
                <div className="danger-actions">
                    <button className="btn btn-outline-danger">
                        🗑️ Delete All Data
                    </button>
                    <button className="btn btn-outline-danger">
                        ❌ Delete Account
                    </button>
                </div>
            </div>

            <style>{`
                .settings-card {
                    background: var(--surface-glass);
                    backdrop-filter: blur(12px);
                    border: 1px solid var(--surface-border);
                    border-radius: var(--radius-2xl);
                    padding: var(--space-6);
                    margin-bottom: var(--space-6);
                    max-width: 700px;
                }

                .settings-section-header {
                    display: flex;
                    align-items: center;
                    gap: var(--space-3);
                    margin-bottom: var(--space-5);
                    padding-bottom: var(--space-3);
                    border-bottom: 1px solid var(--surface-border);
                }

                .settings-icon {
                    font-size: 1.5rem;
                }

                .settings-section-header h3 {
                    margin: 0;
                    font-size: var(--font-size-lg);
                    color: var(--text-primary);
                }

                .setting-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: var(--space-4) 0;
                    border-bottom: 1px solid var(--surface-border);
                }

                .setting-row:last-child {
                    border-bottom: none;
                }

                .setting-row.vertical {
                    flex-direction: column;
                    align-items: stretch;
                    gap: var(--space-2);
                }

                .setting-info {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .setting-info label {
                    font-weight: 500;
                    color: var(--text-primary);
                }

                .setting-description {
                    font-size: var(--font-size-sm);
                    color: var(--text-tertiary);
                }

                /* Toggle Switch */
                .toggle-switch {
                    position: relative;
                    display: inline-block;
                    width: 52px;
                    height: 28px;
                    flex-shrink: 0;
                }

                .toggle-switch input {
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
                    background: var(--bg-tertiary);
                    transition: 0.3s;
                    border-radius: var(--radius-full);
                    border: 1px solid var(--surface-border);
                }

                .toggle-slider:before {
                    position: absolute;
                    content: "";
                    height: 20px;
                    width: 20px;
                    left: 3px;
                    bottom: 3px;
                    background: var(--text-primary);
                    transition: 0.3s;
                    border-radius: 50%;
                }

                .toggle-switch input:checked + .toggle-slider {
                    background: linear-gradient(135deg, var(--color-primary-from), var(--color-primary-to));
                    border-color: var(--color-primary-from);
                }

                .toggle-switch input:checked + .toggle-slider:before {
                    transform: translateX(24px);
                    background: white;
                }

                /* Number Input */
                .setting-input-group {
                    display: flex;
                    align-items: center;
                    gap: var(--space-2);
                }

                .setting-number-input {
                    width: 70px;
                    padding: var(--space-2) var(--space-3);
                    border: 1px solid var(--surface-border);
                    border-radius: var(--radius-lg);
                    background: var(--bg-tertiary);
                    color: var(--text-primary);
                    font-size: var(--font-size-base);
                    text-align: center;
                }

                .setting-number-input:focus {
                    outline: none;
                    border-color: var(--color-primary-from);
                    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
                }

                .input-suffix {
                    font-size: var(--font-size-sm);
                    color: var(--text-tertiary);
                }

                /* Text Input */
                .setting-text-input {
                    width: 100%;
                    padding: var(--space-3) var(--space-4);
                    border: 1px solid var(--surface-border);
                    border-radius: var(--radius-lg);
                    background: var(--bg-tertiary);
                    color: var(--text-primary);
                    font-size: var(--font-size-base);
                }

                .setting-text-input:focus {
                    outline: none;
                    border-color: var(--color-primary-from);
                    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
                }

                .input-disabled {
                    background: var(--bg-secondary);
                    color: var(--text-tertiary);
                    cursor: not-allowed;
                    width: 100%;
                    padding: var(--space-3) var(--space-4);
                    border: 1px solid var(--surface-border);
                    border-radius: var(--radius-lg);
                    font-size: var(--font-size-base);
                }

                .helper-text {
                    font-size: 0.8em;
                    color: var(--text-tertiary);
                }

                .settings-form {
                    display: flex;
                    flex-direction: column;
                    gap: var(--space-4);
                }

                .message {
                    padding: var(--space-3) var(--space-4);
                    border-radius: var(--radius-lg);
                    font-size: 0.9em;
                    display: flex;
                    align-items: center;
                    gap: var(--space-2);
                }

                .message.success {
                    background: rgba(34, 197, 94, 0.15);
                    color: var(--color-success);
                    border: 1px solid rgba(34, 197, 94, 0.3);
                }

                .message.error {
                    background: rgba(239, 68, 68, 0.15);
                    color: var(--color-danger);
                    border: 1px solid rgba(239, 68, 68, 0.3);
                }

                .form-actions {
                    margin-top: var(--space-4);
                }

                /* Danger Zone */
                .danger-zone {
                    border-color: rgba(239, 68, 68, 0.3);
                }

                .danger-zone .settings-section-header {
                    border-color: rgba(239, 68, 68, 0.2);
                }

                .danger-zone h3 {
                    color: var(--color-danger);
                }

                .danger-text {
                    color: var(--text-tertiary);
                    margin-bottom: var(--space-4);
                }

                .danger-actions {
                    display: flex;
                    gap: var(--space-3);
                    flex-wrap: wrap;
                }

                .btn-outline-danger {
                    color: var(--color-danger);
                    border: 1px solid var(--color-danger);
                    background: transparent;
                    padding: var(--space-2) var(--space-4);
                    border-radius: var(--radius-lg);
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .btn-outline-danger:hover {
                    background: var(--color-danger);
                    color: white;
                }

                @media (max-width: 640px) {
                    .setting-row {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: var(--space-3);
                    }
                }
            `}</style>
        </div>
    );
}

export default SettingsView;
