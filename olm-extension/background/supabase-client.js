// =====================================================
// OLM EXTENSION - SUPABASE CLIENT
// Lightweight REST API client for Supabase
// =====================================================

// Configuration - Replace with your Supabase credentials
const SUPABASE_URL = 'https://oxzfmmlftgdtamrwhuif.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94emZtbWxmdGdkdGFtcndodWlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0ODM4MDgsImV4cCI6MjA4NTA1OTgwOH0.zUwsiN2TI48rXqSF-gQdo2aBvuy5DvBgtYE7TGDGEo8';

export class SupabaseClient {
    constructor() {
        this.baseUrl = SUPABASE_URL;
        this.anonKey = SUPABASE_ANON_KEY;
    }

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    async signIn(email, password) {
        try {
            const response = await fetch(`${this.baseUrl}/auth/v1/token?grant_type=password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.anonKey
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            // Store session
            await chrome.storage.local.set({
                session: {
                    access_token: data.access_token,
                    refresh_token: data.refresh_token,
                    user: data.user,
                    expires_at: Date.now() + (data.expires_in * 1000)
                }
            });

            return { user: data.user, session: data };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }

    async signOut() {
        const session = await this.getSession();

        if (session?.access_token) {
            await fetch(`${this.baseUrl}/auth/v1/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'apikey': this.anonKey
                }
            });
        }

        await chrome.storage.local.remove('session');
    }

    async getSession() {
        const { session } = await chrome.storage.local.get('session');

        if (!session) {
            return null;
        }

        // Check if token expired
        if (session.expires_at && Date.now() >= session.expires_at) {
            // Try to refresh
            const refreshed = await this.refreshSession(session.refresh_token);
            return refreshed;
        }

        return session;
    }

    async refreshSession(refreshToken) {
        try {
            const response = await fetch(`${this.baseUrl}/auth/v1/token?grant_type=refresh_token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.anonKey
                },
                body: JSON.stringify({ refresh_token: refreshToken })
            });

            const data = await response.json();

            if (!response.ok) {
                await chrome.storage.local.remove('session');
                return null;
            }

            const newSession = {
                access_token: data.access_token,
                refresh_token: data.refresh_token,
                user: data.user,
                expires_at: Date.now() + (data.expires_in * 1000)
            };

            await chrome.storage.local.set({ session: newSession });
            return newSession;
        } catch (error) {
            console.error('Error refreshing session:', error);
            await chrome.storage.local.remove('session');
            return null;
        }
    }

    async isAuthenticated() {
        const session = await this.getSession();
        return !!session?.access_token;
    }

    async getUserId() {
        const session = await this.getSession();
        return session?.user?.id || null;
    }

    // =====================================================
    // DATABASE OPERATIONS
    // =====================================================

    async getAuthHeaders() {
        const session = await this.getSession();

        if (!session?.access_token) {
            throw new Error('Not authenticated');
        }

        return {
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': this.anonKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        };
    }

    async insertActivities(activities) {
        try {
            const headers = await this.getAuthHeaders();

            const response = await fetch(`${this.baseUrl}/rest/v1/activity_logs`, {
                method: 'POST',
                headers,
                body: JSON.stringify(activities)
            });

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            return { data };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }

    async getPoints() {
        try {
            const headers = await this.getAuthHeaders();
            const userId = await this.getUserId();

            const response = await fetch(
                `${this.baseUrl}/rest/v1/points?user_id=eq.${userId}&select=*`,
                { headers }
            );

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            return { data: data[0] || null };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }

    async getStreaks() {
        try {
            const headers = await this.getAuthHeaders();
            const userId = await this.getUserId();

            const response = await fetch(
                `${this.baseUrl}/rest/v1/streaks?user_id=eq.${userId}&select=*`,
                { headers }
            );

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            return { data: data[0] || null };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }

    async getProfile() {
        try {
            const headers = await this.getAuthHeaders();
            const userId = await this.getUserId();

            const response = await fetch(
                `${this.baseUrl}/rest/v1/profiles?id=eq.${userId}&select=*`,
                { headers }
            );

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            return { data: data[0] || null };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }

    async getLatestInsight() {
        try {
            const headers = await this.getAuthHeaders();
            const userId = await this.getUserId();

            const response = await fetch(
                `${this.baseUrl}/rest/v1/ai_insights?user_id=eq.${userId}&is_read=eq.false&order=created_at.desc&limit=1`,
                { headers }
            );

            const data = await response.json();

            if (!response.ok) {
                return { error: data };
            }

            return { data: data[0] || null };
        } catch (error) {
            return { error: { message: error.message } };
        }
    }
}

export default SupabaseClient;
