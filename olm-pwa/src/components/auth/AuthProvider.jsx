// =====================================================
// AUTH PROVIDER COMPONENT
// Provides authentication context throughout the app
// =====================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, getUserProfile } from '../../services/supabase';

// Create Auth Context
const AuthContext = createContext(null);

// Auth Provider Component
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Initialize auth state
    useEffect(() => {
        let mounted = true;

        const initAuth = async () => {
            try {
                // Safety timeout to prevent infinite loading
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Auth initialization timed out')), 5000)
                );

                // Get initial session with timeout race
                const sessionPromise = supabase.auth.getSession();

                const { data: { session }, error: sessionError } = await Promise.race([
                    sessionPromise,
                    timeoutPromise
                ]);

                if (sessionError) throw sessionError;

                if (session?.user) {
                    if (mounted) setUser(session.user);

                    // Sync with extension
                    import('../../services/extensionBridge').then(({ notifyExtensionAuthChange }) => {
                        notifyExtensionAuthChange('SIGNED_IN', session, session.user);
                    });

                    // Also race profile loading
                    await Promise.race([
                        loadProfile(session.user.id),
                        new Promise((resolve) => setTimeout(resolve, 3000)) // Give profile load 3s max then continue
                    ]);
                }
            } catch (err) {
                // Only log real errors, not our safety timeout
                if (err.message !== 'Auth initialization timed out') {
                    console.error('Error initializing auth:', err);
                    if (mounted) setError(err.message);
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        initAuth();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                console.log('Auth event:', event);

                // Sync with extension
                import('../../services/extensionBridge').then(({ notifyExtensionAuthChange }) => {
                    notifyExtensionAuthChange(event, session, session?.user);
                });

                if (session?.user) {
                    if (mounted) setUser(session.user);
                    // Also race profile loading with timeout
                    await Promise.race([
                        loadProfile(session.user.id),
                        new Promise((resolve) => setTimeout(resolve, 3000))
                    ]);
                } else {
                    if (mounted) {
                        setUser(null);
                        setProfile(null);
                    }
                }
                if (mounted) setLoading(false);
            }
        );

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    // Load user profile
    const loadProfile = async (userId) => {
        try {
            const profileData = await getUserProfile(userId);
            setProfile(profileData);
        } catch (err) {
            console.error('Error loading profile:', err);
            setError(err.message);
        }
    };

    // Sign in function
    const signIn = async (email, password) => {
        setLoading(true);
        setError(null);

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;
            return data;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Sign up function
    const signUp = async (email, password, displayName, role = 'student') => {
        setLoading(true);
        setError(null);

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        display_name: displayName,
                        role: role
                    }
                }
            });

            if (error) throw error;
            return data;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Sign out function
    const signOut = async () => {
        setLoading(true);

        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            setUser(null);
            setProfile(null);
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Context value
    const value = {
        user,
        profile,
        loading,
        error,
        signIn,
        signUp,
        signOut,
        isAuthenticated: !!user,
        isStudent: profile?.role === 'student',
        isTeacher: profile?.role === 'teacher',
        isManagement: profile?.role === 'management'
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom hook to use auth context
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }

    return context;
}

export default AuthProvider;
