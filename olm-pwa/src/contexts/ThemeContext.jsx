// =====================================================
// THEME CONTEXT - DARK/LIGHT/SYSTEM THEME MANAGEMENT
// Modern glassmorphic theme with smooth transitions
// =====================================================

import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const themes = {
    dark: 'dark',
    light: 'light',
    system: 'system'
};

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(() => {
        const saved = localStorage.getItem('olm-theme');
        return saved || themes.system;
    });
    const [resolvedTheme, setResolvedTheme] = useState('dark');

    // Resolve the actual theme based on system preference
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const updateResolvedTheme = () => {
            if (theme === themes.system) {
                setResolvedTheme(mediaQuery.matches ? 'dark' : 'light');
            } else {
                setResolvedTheme(theme);
            }
        };

        updateResolvedTheme();

        if (theme === themes.system) {
            mediaQuery.addEventListener('change', updateResolvedTheme);
            return () => mediaQuery.removeEventListener('change', updateResolvedTheme);
        }
    }, [theme]);

    // Apply theme to document
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', resolvedTheme);
        document.body.classList.remove('theme-dark', 'theme-light');
        document.body.classList.add(`theme-${resolvedTheme}`);
    }, [resolvedTheme]);

    const changeTheme = (newTheme) => {
        setTheme(newTheme);
        localStorage.setItem('olm-theme', newTheme);
    };

    return (
        <ThemeContext.Provider value={{
            theme,
            resolvedTheme,
            changeTheme,
            isDark: resolvedTheme === 'dark'
        }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}

// Theme Toggle Component
export function ThemeToggle() {
    const { theme, changeTheme } = useTheme();

    const themeOptions = [
        { value: 'light', icon: '☀️', label: 'Light' },
        { value: 'dark', icon: '🌙', label: 'Dark' },
        { value: 'system', icon: '💻', label: 'System' }
    ];

    return (
        <div className="theme-toggle">
            {themeOptions.map((opt) => (
                <button
                    key={opt.value}
                    className={`theme-toggle-btn ${theme === opt.value ? 'active' : ''}`}
                    onClick={() => changeTheme(opt.value)}
                    title={opt.label}
                >
                    <span className="theme-toggle-icon">{opt.icon}</span>
                    <span className="theme-toggle-label">{opt.label}</span>
                </button>
            ))}

            <style>{`
                .theme-toggle {
                    display: flex;
                    gap: 4px;
                    padding: 4px;
                    background: var(--surface-glass);
                    border-radius: var(--radius-xl);
                    border: 1px solid var(--surface-border);
                }
                
                .theme-toggle-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 12px;
                    border: none;
                    background: transparent;
                    color: var(--text-secondary);
                    border-radius: var(--radius-lg);
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-size: 0.875rem;
                }
                
                .theme-toggle-btn:hover {
                    background: var(--surface-glass-light);
                    color: var(--text-primary);
                }
                
                .theme-toggle-btn.active {
                    background: linear-gradient(135deg, var(--color-primary-from), var(--color-primary-to));
                    color: white;
                    box-shadow: var(--shadow-glow-cyan);
                }
                
                .theme-toggle-icon {
                    font-size: 1rem;
                }
                
                .theme-toggle-label {
                    font-weight: 500;
                }
                
                @media (max-width: 640px) {
                    .theme-toggle-label {
                        display: none;
                    }
                    .theme-toggle-btn {
                        padding: 8px;
                    }
                }
            `}</style>
        </div>
    );
}

export default ThemeContext;
