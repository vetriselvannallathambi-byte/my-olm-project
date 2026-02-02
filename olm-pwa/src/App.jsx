// =====================================================
// MAIN APP COMPONENT
// Root component with routing, auth, and theme
// =====================================================

import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './components/auth/AuthProvider';
import { ThemeProvider } from './contexts/ThemeContext';
import Login from './components/auth/Login';
import StudentDashboard from './components/dashboards/StudentDashboard';
import EnhancedStudentDashboard from './components/dashboards/EnhancedStudentDashboard';
import TeacherDashboard from './components/dashboards/TeacherDashboard';
import ManagementDashboard from './components/dashboards/ManagementDashboard';
import XPNotification from './components/XPNotification';
import './styles/index.css';
import './styles/dashboard.css';
import './styles/gamification.css';

// Dashboard router based on user role
function DashboardRouter() {
  const { loading, isAuthenticated, profile, error } = useAuth();

  // Apply initial theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('olm-theme') || 'dark';
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const resolvedTheme = savedTheme === 'system'
      ? (mediaQuery.matches ? 'dark' : 'light')
      : savedTheme;
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.body.classList.add(`theme-${resolvedTheme}`);
  }, []);

  // Show loading state
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">
          <span className="logo-icon">🎓</span>
          <span className="logo-text">OLM</span>
        </div>
        <div className="loading-spinner"></div>
        <p>Loading your dashboard...</p>

        <style>{`
          .loading-screen {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: var(--space-6);
            background: var(--bg-gradient);
            background-attachment: fixed;
          }
          
          .loading-logo {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          
          .logo-icon {
            font-size: 3rem;
            animation: float 2s ease-in-out infinite;
          }
          
          .logo-text {
            font-size: 2.5rem;
            font-weight: 800;
            background: linear-gradient(135deg, var(--color-primary-from), var(--color-secondary-from));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
          }
          
          .loading-spinner {
            width: 48px;
            height: 48px;
            border: 3px solid var(--surface-border);
            border-top-color: var(--color-primary-from);
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          
          .loading-screen p {
            color: var(--text-secondary);
            font-size: var(--font-size-lg);
          }
          
          @keyframes float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="error-screen">
        <div className="error-content">
          <div className="error-icon">⚠️</div>
          <h2>Connection Error</h2>
          <p className="error-message">{error}</p>
          <p className="hint">
            If this is a "relation does not exist" error, you need to run the database migrations in Supabase.
          </p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            🔄 Retry Connection
          </button>
        </div>

        <style>{`
          .error-screen {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: var(--bg-gradient);
            background-attachment: fixed;
            padding: var(--space-4);
          }
          
          .error-content {
            background: var(--surface-glass);
            backdrop-filter: blur(12px);
            padding: var(--space-8);
            border-radius: var(--radius-2xl);
            border: 1px solid var(--surface-border);
            box-shadow: var(--shadow-xl);
            max-width: 450px;
            text-align: center;
          }
          
          .error-icon {
            font-size: 3rem;
            margin-bottom: var(--space-4);
          }
          
          .error-content h2 {
            color: var(--color-danger);
            margin-bottom: var(--space-3);
            font-size: var(--font-size-2xl);
          }
          
          .error-message {
            color: var(--text-primary);
            margin-bottom: var(--space-4);
          }
          
          .hint {
            font-size: 0.9em;
            color: var(--text-tertiary);
            background: var(--bg-tertiary);
            padding: var(--space-3);
            border-radius: var(--radius-lg);
            margin-bottom: var(--space-5);
          }
        `}</style>
      </div>
    );
  }

  // Show login if not authenticated
  if (!isAuthenticated) {
    return <Login />;
  }

  // Show role-based dashboard
  switch (profile?.role) {
    case 'teacher':
      return <TeacherDashboard />;
    case 'management':
      return <ManagementDashboard />;
    case 'student':
    default:
      return <StudentDashboard />;
  }
}

// Main App component
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DashboardRouter />
        <XPNotification />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
