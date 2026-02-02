// =====================================================
// SUPABASE CLIENT INITIALIZATION
// Main Supabase client with auth helpers
// =====================================================

import { createClient } from '@supabase/supabase-js';

// Environment variables (set in .env file)
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'Missing Supabase environment variables. ' +
        'Please set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in your .env file.'
    );
}

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    },
    realtime: {
        params: {
            eventsPerSecond: 10
        }
    }
});

// =====================================================
// AUTH HELPERS
// =====================================================

/**
 * Sign up a new user with email and password
 */
export async function signUp(email, password, displayName, role = 'student') {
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
}

/**
 * Sign in with email and password
 */
export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) throw error;
    return data;
}

/**
 * Sign in with OAuth provider (Google, GitHub, etc.)
 */
export async function signInWithProvider(provider) {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
            redirectTo: window.location.origin
        }
    });

    if (error) throw error;
    return data;
}

/**
 * Sign out current user
 */
export async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

/**
 * Get current session
 */
export async function getSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
}

/**
 * Get current user
 */
export async function getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
}

/**
 * Reset password
 */
export async function resetPassword(email) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
    });

    if (error) throw error;
    return data;
}

// =====================================================
// PROFILE HELPERS
// =====================================================

/**
 * Get user profile with role
 */
export async function getUserProfile(userId) {
    let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

    if (error) throw error;

    // Auto-heal: If profile doesn't exist but user is authenticated, create it
    if (!data) {
        console.log('Profile missing, auto-creating...');
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
            const { data: newProfile, error: createError } = await supabase
                .from('profiles')
                .insert([{
                    id: userId,
                    email: user.email,
                    display_name: user.user_metadata?.display_name || user.email.split('@')[0],
                    role: user.user_metadata?.role || 'student'
                }])
                .select()
                .single();

            if (createError) throw createError;

            // Also initialize points and streaks if they don't exist
            await supabase.from('points').insert([{ user_id: userId }]).select();
            await supabase.from('streaks').insert([{ user_id: userId }]).select();

            data = newProfile;
        }
    }

    return data;
}

/**
 * Update user profile
 */
export async function updateProfile(userId, updates) {
    const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

// =====================================================
// REALTIME HELPERS
// =====================================================

/**
 * Subscribe to points changes
 */
export function subscribeToPoints(userId, callback) {
    return supabase
        .channel(`points:${userId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'points',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

/**
 * Subscribe to streaks changes
 */
export function subscribeToStreaks(userId, callback) {
    return supabase
        .channel(`streaks:${userId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'streaks',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

/**
 * Subscribe to new badges
 */
export function subscribeToBadges(userId, callback) {
    return supabase
        .channel(`badges:${userId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'badges',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

/**
 * Subscribe to AI insights
 */
export function subscribeToInsights(userId, callback) {
    return supabase
        .channel(`insights:${userId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'ai_insights',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                callback(payload.new);
            }
        )
        .subscribe();
}

/**
 * Directly sync activity to Supabase (fallback when extension sync fails)
 */
export async function syncActivity(userId, platform, duration, url = 'unknown', title = 'Study Session') {
    try {
        const { data, error } = await supabase.rpc('add_xp', {
            p_user_id: userId,
            p_xp_amount: Math.floor((duration / 60) * 5),
            p_platform: platform,
            p_duration: duration,
            p_url: url,
            p_title: title
        });

        if (error) throw error;
        return data;
    } catch (err) {
        console.error('Failed to sync activity:', err);
        throw err;
    }
}

/**
 * Get user session with auth token (for extension)
 */
export async function getAuthSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
}

export default supabase;

