// =====================================================
// LOGIN COMPONENT
// Handles user authentication with email/password
// =====================================================

import React, { useState } from 'react';
import { useAuth } from './AuthProvider';
import '../../styles/index.css';

function Login() {
    const { signIn, signUp, loading, error } = useAuth();
    const [isSignUp, setIsSignUp] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        displayName: '',
        role: 'student'
    });
    const [formError, setFormError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setFormError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        try {
            if (isSignUp) {
                if (!formData.displayName) {
                    setFormError('Please enter your name');
                    return;
                }
                await signUp(formData.email, formData.password, formData.displayName, formData.role);
            } else {
                await signIn(formData.email, formData.password);
            }
        } catch (err) {
            setFormError(err.message);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                {/* Logo and branding */}
                <div className="login-header">
                    <div className="login-logo">
                        <span className="login-logo-icon">🎓</span>
                        <span className="login-logo-text">OLM</span>
                    </div>
                    <h1 className="login-title">
                        {isSignUp ? 'Create Account' : 'Welcome Back'}
                    </h1>
                    <p className="login-subtitle">
                        {isSignUp
                            ? 'Start your gamified learning journey'
                            : 'Continue your learning streak'}
                    </p>
                </div>

                {/* Login form */}
                <form className="login-form" onSubmit={handleSubmit}>
                    {isSignUp && (
                        <div className="form-group">
                            <label className="label" htmlFor="displayName">Full Name</label>
                            <input
                                type="text"
                                id="displayName"
                                name="displayName"
                                className="input"
                                placeholder="Enter your name"
                                value={formData.displayName}
                                onChange={handleChange}
                                required={isSignUp}
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label className="label" htmlFor="email">Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            className="input"
                            placeholder="Enter your email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="label" htmlFor="password">Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            className="input"
                            placeholder="Enter your password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                        />
                    </div>

                    {isSignUp && (
                        <div className="form-group">
                            <label className="label" htmlFor="role">I am a</label>
                            <select
                                id="role"
                                name="role"
                                className="input"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="student">Student</option>
                                <option value="teacher">Teacher</option>
                                <option value="management">Management</option>
                            </select>
                        </div>
                    )}

                    {(formError || error) && (
                        <div className="form-error">
                            {formError || error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary login-btn"
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="spinner" style={{ width: 20, height: 20 }}></span>
                        ) : (
                            isSignUp ? 'Create Account' : 'Sign In'
                        )}
                    </button>
                </form>

                {/* Toggle sign up/sign in */}
                <div className="login-toggle">
                    <span className="login-toggle-text">
                        {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                    </span>
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                            setIsSignUp(!isSignUp);
                            setFormError('');
                        }}
                    >
                        {isSignUp ? 'Sign In' : 'Sign Up'}
                    </button>
                </div>

                {/* Features highlight */}
                <div className="login-features">
                    <div className="login-feature">
                        <span className="login-feature-icon">🔥</span>
                        <span>Daily Streaks</span>
                    </div>
                    <div className="login-feature">
                        <span className="login-feature-icon">⚡</span>
                        <span>XP Points</span>
                    </div>
                    <div className="login-feature">
                        <span className="login-feature-icon">🏆</span>
                        <span>Badges</span>
                    </div>
                </div>
            </div>

            <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, var(--color-slate-900), var(--color-slate-800));
          padding: var(--space-4);
        }

        .login-container {
          width: 100%;
          max-width: 420px;
          background: var(--color-bg-secondary);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-2xl);
          padding: var(--space-8);
        }

        .login-header {
          text-align: center;
          margin-bottom: var(--space-8);
        }

        .login-logo {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
        }

        .login-logo-icon {
          font-size: 2rem;
        }

        .login-logo-text {
          font-size: var(--font-size-2xl);
          font-weight: 800;
          background: linear-gradient(135deg, var(--color-primary-400), var(--color-primary-600));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .login-title {
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--color-text);
          margin-bottom: var(--space-2);
        }

        .login-subtitle {
          color: var(--color-text-secondary);
          font-size: var(--font-size-base);
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .form-group {
          display: flex;
          flex-direction: column;
        }

        .form-error {
          background: var(--color-danger-light);
          color: var(--color-danger);
          padding: var(--space-3);
          border-radius: var(--radius-md);
          font-size: var(--font-size-sm);
        }

        .login-btn {
          width: 100%;
          padding: var(--space-4);
          font-size: var(--font-size-base);
          margin-top: var(--space-2);
        }

        .login-toggle {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          margin-top: var(--space-6);
          padding-top: var(--space-6);
          border-top: 1px solid var(--color-border);
        }

        .login-toggle-text {
          color: var(--color-text-secondary);
          font-size: var(--font-size-sm);
        }

        .login-features {
          display: flex;
          justify-content: center;
          gap: var(--space-6);
          margin-top: var(--space-6);
        }

        .login-feature {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-1);
          font-size: var(--font-size-sm);
          color: var(--color-text-secondary);
        }

        .login-feature-icon {
          font-size: 1.5rem;
        }
      `}</style>
        </div>
    );
}

export default Login;
