// =====================================================
// OLM EXTENSION - SERVICE WORKER
// Role-based tracking AND blocking for students only
// =====================================================

// Configuration
const SUPABASE_URL = '';  // Set from storage
const SUPABASE_ANON_KEY = '';  // Set from storage
const HEARTBEAT_INTERVAL = 30000;  // 30 seconds
const XP_PER_MINUTE = 5;
const MIN_SESSION_DURATION = 30;  // Minimum 30 seconds to count as a learning session

// State
let supabaseUrl = '';
let supabaseKey = '';
let accessToken = '';  // User's JWT token for authenticated requests
let currentUser = null;
let isStudent = false;
let isSessionActive = false;
let currentSession = null;
let blockedPatterns = [];
let allowedPatterns = [];

// Page session tracking - tracks learning on each page
let pageSessions = new Map();  // Maps tabId -> { url, title, platform, startTime, accumulatedDuration }

// =====================================================
// INITIALIZATION
// =====================================================

chrome.runtime.onInstalled.addListener(() => {
    console.log('OLM Extension installed');
    loadConfig();
});

chrome.runtime.onStartup.addListener(() => {
    console.log('OLM Extension started');
    loadConfig();
});

async function loadConfig() {
    const data = await chrome.storage.local.get(['supabaseUrl', 'supabaseKey', 'accessToken', 'user', 'currentSession']);

    supabaseUrl = data.supabaseUrl || '';
    supabaseKey = data.supabaseKey || '';
    accessToken = data.accessToken || '';  // Load the JWT token
    currentUser = data.user || null;
    currentSession = data.currentSession || null;

    if (currentUser) {
        const role = currentUser.user_metadata?.role || 'student';
        isStudent = role === 'student';
        isSessionActive = currentSession?.isActive || false;
    }

    // Always load blocking rules (with fallback to static patterns)
    await loadBlockingRules();

    // If there's an active session, enable blocking
    if (currentSession?.isActive) {
        isSessionActive = true;
        await updateBlockingRules(true);
    }

    // Setup alarms
    chrome.alarms.create('heartbeat', { periodInMinutes: 0.5 });
    chrome.alarms.create('keepalive', { periodInMinutes: 1 });
}

// =====================================================
// BLOCKING RULES MANAGEMENT
// =====================================================

async function loadBlockingRules() {
    try {
        let loaded = false;

        // Try to load from Supabase if configured
        if (supabaseUrl && supabaseKey) {
            try {
                // Fetch blocked sites from Supabase
                const blockedRes = await fetch(`${supabaseUrl}/rest/v1/blocked_sites?is_active=eq.true&select=url_pattern`, {
                    headers: {
                        'apikey': supabaseKey,
                        'Authorization': `Bearer ${supabaseKey}`
                    }
                });

                if (blockedRes.ok) {
                    const blocked = await blockedRes.json();
                    blockedPatterns = blocked.map(b => b.url_pattern);
                }

                // Fetch allowed sites
                const allowedRes = await fetch(`${supabaseUrl}/rest/v1/allowed_sites?is_active=eq.true&select=url_pattern`, {
                    headers: {
                        'apikey': supabaseKey,
                        'Authorization': `Bearer ${supabaseKey}`
                    }
                });

                if (allowedRes.ok) {
                    const allowed = await allowedRes.json();
                    allowedPatterns = allowed.map(a => a.url_pattern);
                }

                loaded = true;
                console.log('Loaded rules from Supabase');
            } catch (e) {
                console.log('Supabase load failed, using fallbacks');
            }
        }

        // Fallback if not loaded
        if (!loaded || blockedPatterns.length === 0) {
            console.log('Using fallback blocking rules');
            blockedPatterns = [
                'facebook.com',
                'instagram.com',
                'twitter.com',
                'tiktok.com',
                'reddit.com',
                'netflix.com',
                'twitch.tv',
                'hulu.com',
                'disneyplus.com'
            ];
        }

        // ALWAYS use comprehensive allowed patterns (these match the manifest content_scripts)
        if (!loaded || allowedPatterns.length === 0) {
            allowedPatterns = [
                // Core learning platforms
                'coursera.org',
                'udemy.com',
                'edx.org',
                'khanacademy.org',
                'nptel.ac.in',
                // Coding & Tech
                'stackoverflow.com',
                'github.com',
                'leetcode.com',
                'hackerrank.com',
                'geeksforgeeks.org',
                'codecademy.com',
                'freecodecamp.org',
                'w3schools.com',
                'developer.mozilla.org',
                'codewars.com',
                'exercism.org',
                'codingame.com',
                'topcoder.com',
                'kaggle.com',
                // Video & Content
                'youtube.com',
                'skillshare.com',
                'linkedin.com',
                'pluralsight.com',
                'udacity.com',
                'masterclass.com',
                'medium.com',
                'dev.to',
                // Indian Education
                'unacademy.com',
                'byjus.com',
                'vedantu.com',
                'swayam.gov.in',
                'toppr.com',
                'physicswallah.live',
                'testbook.com',
                // Reference & Research
                'wikipedia.org',
                'scholar.google.com',
                'researchgate.net',
                'academia.edu',
                // Language & Other
                'brilliant.org',
                'duolingo.com'
            ];
        }

        console.log('Active blocking rules:', blockedPatterns.length, 'blocked,', allowedPatterns.length, 'allowed');

        // Update blocking rules if session is active
        if (isSessionActive) {
            await updateBlockingRules(true);
        }
    } catch (error) {
        console.error('Failed to load blocking rules:', error);
    }
}

async function updateBlockingRules(enable) {
    try {
        // First remove all existing dynamic rules
        const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
        const ruleIdsToRemove = existingRules.map(r => r.id);

        if (ruleIdsToRemove.length > 0) {
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: ruleIdsToRemove
            });
        }

        if (!enable || blockedPatterns.length === 0) {
            console.log('Blocking disabled');
            return;
        }

        // Create redirect rules for blocked sites
        // Use a base offset to avoid ID collisions
        const rules = blockedPatterns.map((pattern, index) => ({
            id: index + 1,
            priority: 1,
            action: {
                type: 'redirect',
                redirect: {
                    extensionPath: `/blocked/blocked.html?url=${encodeURIComponent(pattern)}`
                }
            },
            condition: {
                urlFilter: `*://*.${pattern}/*`,
                resourceTypes: ['main_frame']
            }
        }));

        // Add rules for non-www versions too
        // Start IDs after the first set
        const additionalRules = blockedPatterns.map((pattern, index) => ({
            id: blockedPatterns.length + index + 1,
            priority: 1,
            action: {
                type: 'redirect',
                redirect: {
                    extensionPath: `/blocked/blocked.html?url=${encodeURIComponent(pattern)}`
                }
            },
            condition: {
                urlFilter: `*://${pattern}/*`,
                resourceTypes: ['main_frame']
            }
        }));

        const allRules = [...rules, ...additionalRules];

        await chrome.declarativeNetRequest.updateDynamicRules({
            addRules: allRules,
            removeRuleIds: ruleIdsToRemove // Remove old ones in same call to avoid conflicts
        });

        console.log('Blocking rules enabled:', allRules.length, 'rules');
    } catch (error) {
        console.error('Failed to update blocking rules:', error);
    }
}

// =====================================================
// STUDY SESSION CONTROL
// =====================================================

async function startStudySession() {
    // Allow session to start even without full auth
    // The extension might not have synced auth state yet
    console.log('Starting study session...');

    isSessionActive = true;
    currentSession = {
        id: crypto.randomUUID(),
        startTime: Date.now(),
        isActive: true,
        totalDuration: 0,
        totalXP: 0
    };

    await chrome.storage.local.set({ currentSession });
    await updateBlockingRules(true);

    // Notify all tabs
    notifyAllTabs({ type: 'SESSION_STARTED', session: currentSession });

    console.log('Study session started:', currentSession.id);
    return { success: true, session: currentSession };
}

async function endStudySession() {
    isSessionActive = false;

    // Sync all accumulated page sessions to database
    await endAllPageSessions();

    if (currentSession) {
        currentSession.isActive = false;
        currentSession.endTime = Date.now();
        currentSession.totalDuration = Math.floor((currentSession.endTime - currentSession.startTime) / 1000);
    }

    await chrome.storage.local.set({ currentSession });
    await updateBlockingRules(false);

    // Notify all tabs
    notifyAllTabs({ type: 'SESSION_ENDED', session: currentSession });

    const result = { success: true, session: currentSession };
    currentSession = null;

    return result;
}

// =====================================================
// MESSAGE HANDLING
// =====================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse);
    return true;
});

async function handleMessage(message, sender) {
    switch (message.type) {
        case 'AUTH_UPDATE':
            return handleAuthUpdate(message.data);

        case 'START_SESSION':
            return startStudySession();

        case 'END_SESSION':
            return endStudySession();

        case 'GET_TRACKING_STATE':
            return {
                user: currentUser,
                isStudent,
                isSessionActive,
                session: currentSession,
                blockedCount: blockedPatterns.length
            };

        case 'GET_OVERLAY_CONFIG':
            return getOverlayConfig(message.url);

        case 'ACTIVITY_HEARTBEAT':
            return handleHeartbeat(message.data, sender);

        case 'PING':
            return { pong: true };

        default:
            return { error: 'Unknown message type' };
    }
}

async function handleAuthUpdate(data) {
    // Update config if provided
    if (data.config) {
        supabaseUrl = data.config.supabaseUrl || supabaseUrl;
        supabaseKey = data.config.supabaseKey || supabaseKey;
        await chrome.storage.local.set({ supabaseUrl, supabaseKey });
    }

    if (data.event === 'SIGNED_IN' && data.user) {
        currentUser = data.user;
        const role = data.user.user_metadata?.role || 'student';
        isStudent = role === 'student';

        // Store the access token for authenticated API calls
        if (data.session?.access_token) {
            accessToken = data.session.access_token;
            await chrome.storage.local.set({ accessToken });
        }

        await chrome.storage.local.set({ user: data.user });

        if (isStudent) {
            await loadBlockingRules();
        }

        console.log('OLM: User signed in', { isStudent, hasToken: !!accessToken });
        return { success: true, isStudent };
    } else if (data.event === 'SIGNED_OUT') {
        // Complete session cleanup
        currentUser = null;
        isStudent = false;
        isSessionActive = false;
        accessToken = '';  // Clear the token

        // End any active session first
        if (currentSession) {
            await endStudySession();
        }

        // Reset session state completely
        currentSession = null;

        // Clear all user data from storage
        await chrome.storage.local.remove(['user', 'currentSession', 'accessToken']);

        // Notify all tabs to stop tracking
        notifyAllTabs({ type: 'SESSION_ENDED', session: null });

        console.log('OLM: User signed out');
        return { success: true };
    }

    return { success: false };
}

function getOverlayConfig(url) {
    if (!url) {
        return { shouldShow: false, isTracking: false };
    }

    try {
        const hostname = new URL(url).hostname.toLowerCase();

        // Never show on localhost (main app)
        if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
            return { shouldShow: false, isTracking: false };
        }

        // Check if site is blocked
        const isBlocked = blockedPatterns.some(pattern => {
            const cleanPattern = pattern.replace('*.', '').replace('*', '');
            return hostname.includes(cleanPattern);
        });

        if (isBlocked && isSessionActive) {
            return { shouldShow: false, isTracking: false, isBlocked: true };
        }

        // Check if site is in allowed list
        const isAllowed = allowedPatterns.some(pattern => {
            const cleanPattern = pattern.replace('*.', '').replace('*', '').toLowerCase();
            return hostname.includes(cleanPattern);
        });

        // IMPORTANT: If tracker.js is calling this function, it means the content script
        // was injected based on manifest matches - so the site IS educational.
        // We should show the overlay if:
        // 1. Site is explicitly in allowedPatterns, OR
        // 2. Session is active (user is studying, show on any non-blocked site)

        // Always show overlay on allowed educational sites
        // When session is active, also track XP
        const shouldShowOverlay = isAllowed || isSessionActive;

        return {
            shouldShow: shouldShowOverlay,
            isTracking: isSessionActive && !isBlocked,
            session: currentSession,
            platform: getPlatformName(hostname)
        };
    } catch {
        return { shouldShow: false, isTracking: false };
    }
}

function getPlatformName(hostname) {
    // Simple extraction, let tracker.js handle formatting
    const parts = hostname.replace('www.', '').split('.');
    return parts[0] || 'unknown';
}

// =====================================================
// HEARTBEAT & PAGE SESSION TRACKING
// =====================================================

// Check if URL is a learning content page (not homepage)
function isLearningContent(url, title) {
    if (!url) return false;

    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname.toLowerCase();

        // Skip home pages and non-content pages
        const skipPatterns = [
            /^\/?$/,  // Homepage
            /^\/home\/?$/,
            /^\/login\/?$/,
            /^\/signup\/?$/,
            /^\/register\/?$/,
            /^\/account\/?$/,
            /^\/settings\/?$/,
            /^\/search\/?$/,
            /^\/browse\/?$/
        ];

        for (const pattern of skipPatterns) {
            if (pattern.test(pathname)) return false;
        }

        // Check for content indicators in URL
        const learningIndicators = [
            /\/watch/, /\/video/, /\/course/, /\/lesson/, /\/lecture/,
            /\/learn/, /\/tutorial/, /\/exercise/, /\/problem/,
            /\/article/, /\/read/, /\/chapter/, /\/module/,
            /\/quiz/, /\/assessment/, /\/practice/, /\/lab/,
            /\/wiki\//
        ];

        for (const indicator of learningIndicators) {
            if (indicator.test(pathname)) return true;
        }

        // If path is deep (has content), likely learning content
        const pathParts = pathname.split('/').filter(p => p);
        if (pathParts.length >= 2) return true;

        // Check title for learning content indicators
        if (title) {
            const titleLower = title.toLowerCase();
            const titleIndicators = ['course', 'lesson', 'lecture', 'tutorial', 'video', 'learn', 'watch'];
            for (const indicator of titleIndicators) {
                if (titleLower.includes(indicator)) return true;
            }
        }

        return false;
    } catch {
        return false;
    }
}

// Start or update a page session
function trackPageSession(tabId, url, title, platform, duration) {
    const sessionKey = `${tabId}`;

    if (!pageSessions.has(sessionKey)) {
        // New page session
        pageSessions.set(sessionKey, {
            url,
            title,
            platform,
            startTime: Date.now(),
            accumulatedDuration: duration,
            lastUrl: url
        });
    } else {
        const session = pageSessions.get(sessionKey);

        // Check if URL changed significantly (different page)
        if (session.lastUrl !== url) {
            // Sync the old session first if it meets minimum duration
            if (session.accumulatedDuration >= MIN_SESSION_DURATION) {
                syncPageSession(session);
            }

            // Start new session for new page
            pageSessions.set(sessionKey, {
                url,
                title,
                platform,
                startTime: Date.now(),
                accumulatedDuration: duration,
                lastUrl: url
            });
        } else {
            // Same page, accumulate duration
            session.accumulatedDuration += duration;
            session.lastUrl = url;
        }
    }

    return pageSessions.get(sessionKey);
}

// Sync a completed page session to database
async function syncPageSession(session) {
    if (!supabaseUrl || !supabaseKey || !currentUser || !accessToken) {
        console.warn('OLM: Cannot sync - missing auth');
        return { synced: false };
    }

    if (session.accumulatedDuration < MIN_SESSION_DURATION) {
        return { synced: false, reason: 'too_short' };
    }

    const xpEarned = Math.floor((session.accumulatedDuration / 60) * XP_PER_MINUTE);

    try {
        const response = await fetch(`${supabaseUrl}/rest/v1/rpc/add_xp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseKey,
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify({
                p_user_id: currentUser.id,
                p_xp_amount: xpEarned,
                p_platform: session.platform,
                p_duration: session.accumulatedDuration,
                p_url: session.url || 'unknown',
                p_title: session.title || 'Learning Session'
            })
        });

        const data = await response.json();

        if (response.ok && data?.success) {
            console.log('OLM: Page session synced!', {
                platform: session.platform,
                duration: session.accumulatedDuration,
                xp: xpEarned,
                title: session.title
            });
            return { synced: true, xpEarned, data };
        } else {
            console.warn('OLM: Page session sync failed:', data);
            return { synced: false, error: data };
        }
    } catch (error) {
        console.error('OLM: Page session sync error:', error);
        return { synced: false, error };
    }
}

// End all page sessions (e.g., when user ends focus session)
async function endAllPageSessions() {
    for (const [key, session] of pageSessions.entries()) {
        if (session.accumulatedDuration >= MIN_SESSION_DURATION) {
            await syncPageSession(session);
        }
    }
    pageSessions.clear();
}

async function handleHeartbeat(data, sender) {
    if (!isSessionActive || !currentSession) {
        return { tracked: false, reason: 'no_session' };
    }

    const { platform, duration, isActive, url, title } = data;
    const tabId = sender?.tab?.id || 0;

    if (!isActive) {
        return { tracked: false, reason: 'inactive' };
    }

    // Check if this is actual learning content
    if (!isLearningContent(url, title)) {
        return { tracked: false, reason: 'not_learning_content' };
    }

    // Track page session
    const pageSession = trackPageSession(tabId, url, title, platform, duration);

    // Calculate XP
    const xpEarned = Math.floor((duration / 60) * XP_PER_MINUTE);

    // Update session locally immediately (Optimistic UI)
    currentSession.totalDuration += duration;
    currentSession.totalXP += xpEarned;

    await chrome.storage.local.set({ currentSession });

    let synced = false;
    let syncError = null;

    // Sync to database periodically (every 30 seconds of accumulated page time)
    // This batches updates for meaningful sessions
    if (pageSession.accumulatedDuration >= 30 && (pageSession.accumulatedDuration % 30) < duration) {
        const result = await syncPageSession(pageSession);
        synced = result.synced;
        if (!result.synced) syncError = result.error;

        // Reset accumulated after sync to avoid duplicate syncing
        if (synced) {
            pageSession.accumulatedDuration = pageSession.accumulatedDuration % 60;
        }
    }

    return {
        tracked: true,
        xpEarned,
        totalXP: currentSession.totalXP,
        totalDuration: currentSession.totalDuration,
        synced,
        syncError,
        pageSessionDuration: pageSession.accumulatedDuration
    };
}

// =====================================================
// ALARMS
// =====================================================

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'heartbeat' && isSessionActive) {
        // Heartbeat logic handled by content scripts
    }
    if (alarm.name === 'keepalive') {
        // Keep service worker alive
    }
});

// =====================================================
// TAB NAVIGATION - BLOCKING CHECK
// =====================================================

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
    if (details.frameId !== 0) return;  // Only main frame
    if (!isStudent || !isSessionActive) return;

    const url = details.url;

    try {
        const hostname = new URL(url).hostname.toLowerCase();

        // Check if site is blocked
        const isBlocked = blockedPatterns.some(pattern =>
            hostname.includes(pattern.replace('*.', ''))
        );

        if (isBlocked) {
            // Log the blocked attempt
            if (supabaseUrl && supabaseKey && currentUser) {
                fetch(`${supabaseUrl}/rest/v1/blocked_access_logs`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': supabaseKey,
                        'Authorization': `Bearer ${supabaseKey}`
                    },
                    body: JSON.stringify({
                        user_id: currentUser.id,
                        session_id: currentSession?.id,
                        url: url,
                        blocked_pattern: blockedPatterns.find(p => hostname.includes(p.replace('*.', '')))
                    })
                }).catch(console.error);
            }
        }
    } catch (error) {
        console.error('Navigation check error:', error);
    }
});

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function notifyAllTabs(message) {
    try {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
            try {
                await chrome.tabs.sendMessage(tab.id, message);
            } catch {
                // Tab might not have content script
            }
        }
    } catch (error) {
        console.error('Failed to notify tabs:', error);
    }
}

// Initial load
loadConfig();

console.log('OLM Service Worker loaded');
