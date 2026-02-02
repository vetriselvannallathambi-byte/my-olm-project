// =====================================================
// OLM EXTENSION - CONTENT SCRIPT (TRACKER)
// Left-side overlay with role-based visibility
// =====================================================

(function () {
    'use strict';

    // Prevent multiple injections
    if (window.__OLM_TRACKER_LOADED__) return;
    window.__OLM_TRACKER_LOADED__ = true;

    // State
    let overlay = null;
    let isVisible = false;
    let isTracking = false;
    let currentSession = null;
    let isPageActive = true;
    let heartbeatInterval = null;
    let timerInterval = null;
    let lastHeartbeat = Date.now();
    let localDuration = 0;
    let localXP = 0;
    let sessionStartTime = null;

    // Configuration
    const HEARTBEAT_MS = 5000; // 5 seconds for syncing with backend
    const TIMER_MS = 1000; // 1 second for UI updates
    const XP_PER_MINUTE = 5;

    // =====================================================
    // OVERLAY CREATION (LEFT SIDE)
    // =====================================================

    function createOverlay() {
        if (overlay) return;

        overlay = document.createElement('div');
        overlay.id = 'olm-tracker-overlay';
        overlay.innerHTML = `
            <div class="olm-overlay-content">
                <div class="olm-overlay-header">
                    <div class="olm-logo">🎓</div>
                    <span class="olm-title">OLM</span>
                    <div class="olm-status-dot"></div>
                </div>
                <div class="olm-stats" id="olm-stats-active">
                    <div class="olm-stat">
                        <div class="olm-stat-value" id="olm-time">0:00</div>
                        <div class="olm-stat-label">Time</div>
                    </div>
                    <div class="olm-stat">
                        <div class="olm-stat-value" id="olm-xp">0</div>
                        <div class="olm-stat-label">XP</div>
                    </div>
                </div>
                <div class="olm-stats olm-idle-state" id="olm-stats-idle">
                    <div class="olm-idle-message">Start a session<br/>to earn XP!</div>
                </div>
                <div class="olm-platform" id="olm-platform">Learning...</div>
            </div>
        `;

        // Inject styles
        const style = document.createElement('style');
        style.textContent = `
            #olm-tracker-overlay {
                position: fixed;
                left: 0;
                top: 50%;
                transform: translateY(-50%);
                z-index: 2147483647;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                pointer-events: none;
                transition: transform 0.3s ease, opacity 0.3s ease;
            }
            
            #olm-tracker-overlay.hidden {
                transform: translateX(-100%) translateY(-50%);
                opacity: 0;
            }
            
            #olm-tracker-overlay.paused .olm-status-dot {
                background: #f59e0b !important;
                animation: none !important;
            }
            
            .olm-overlay-content {
                background: linear-gradient(135deg, rgba(12, 15, 20, 0.95), rgba(20, 24, 31, 0.95));
                backdrop-filter: blur(16px);
                border-radius: 0 16px 16px 0;
                padding: 16px;
                min-width: 100px;
                box-shadow: 4px 0 24px rgba(0, 0, 0, 0.4), 
                            inset 1px 0 0 rgba(16, 185, 129, 0.2);
                border: 1px solid rgba(16, 185, 129, 0.3);
                border-left: none;
                pointer-events: auto;
            }
            
            .olm-overlay-header {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 12px;
                padding-bottom: 12px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            }
            
            .olm-logo {
                font-size: 20px;
            }
            
            .olm-title {
                font-weight: 700;
                font-size: 14px;
                color: #fff;
                letter-spacing: 1px;
            }
            
            .olm-status-dot {
                width: 10px;
                height: 10px;
                background: #10b981;
                border-radius: 50%;
                margin-left: auto;
                box-shadow: 0 0 10px #10b981;
                animation: pulse 2s infinite;
            }
            
            @keyframes pulse {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.7; transform: scale(1.1); }
            }
            
            .olm-stats {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            
            .olm-stat {
                text-align: center;
            }
            
            .olm-stat-value {
                font-size: 24px;
                font-weight: 700;
                color: #fff;
                line-height: 1;
            }
            
            .olm-stat-label {
                font-size: 10px;
                color: rgba(255, 255, 255, 0.6);
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-top: 4px;
            }
            
            #olm-xp {
                background: linear-gradient(135deg, #10b981, #8b5cf6);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
            }
            
            .olm-platform {
                margin-top: 12px;
                padding-top: 12px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                font-size: 11px;
                color: rgba(255, 255, 255, 0.5);
                text-align: center;
                text-transform: capitalize;
            }
            
            /* Idle state - shown when no session active */
            .olm-idle-state {
                display: none;
            }
            
            #olm-tracker-overlay.idle #olm-stats-active {
                display: none;
            }
            
            #olm-tracker-overlay.idle #olm-stats-idle {
                display: block;
            }
            
            #olm-tracker-overlay.idle .olm-status-dot {
                background: #94a3b8 !important;
                animation: none !important;
            }
            
            .olm-idle-message {
                text-align: center;
                font-size: 12px;
                color: rgba(255, 255, 255, 0.7);
                line-height: 1.4;
                padding: 8px 0;
            }
            
            /* XP Popup Animation */
            .olm-xp-popup {
                position: fixed;
                left: 120px;
                top: 50%;
                transform: translateY(-50%);
                background: linear-gradient(135deg, #f59e0b, #fbbf24);
                color: #000;
                padding: 8px 16px;
                border-radius: 20px;
                font-weight: 700;
                font-size: 14px;
                z-index: 2147483647;
                animation: xpPopup 1.5s ease forwards;
                pointer-events: none;
            }
            
            @keyframes xpPopup {
                0% { opacity: 0; transform: translateY(-50%) translateX(-20px); }
                20% { opacity: 1; transform: translateY(-50%) translateX(0); }
                80% { opacity: 1; transform: translateY(-50%) translateX(0); }
                100% { opacity: 0; transform: translateY(-50%) translateX(20px); }
            }
        `;

        document.head.appendChild(style);
        document.body.appendChild(overlay);
    }

    function showOverlay(platform, isTrackingActive = false) {
        if (!overlay) createOverlay();

        overlay.classList.remove('hidden');
        isVisible = true;

        // Toggle between active and idle state
        if (isTrackingActive) {
            overlay.classList.remove('idle');
        } else {
            overlay.classList.add('idle');
        }

        if (platform) {
            const platformEl = document.getElementById('olm-platform');
            if (platformEl) platformEl.textContent = formatPlatformName(platform);
        }
    }

    function hideOverlay() {
        if (overlay) {
            overlay.classList.add('hidden');
        }
        isVisible = false;
    }

    function updateOverlayStats(duration, xp) {
        const timeEl = document.getElementById('olm-time');
        const xpEl = document.getElementById('olm-xp');

        if (timeEl) {
            const minutes = Math.floor(duration / 60);
            const seconds = duration % 60;
            timeEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }

        if (xpEl) {
            xpEl.textContent = xp.toLocaleString();
        }
    }

    function showXPPopup(xp) {
        const popup = document.createElement('div');
        popup.className = 'olm-xp-popup';
        popup.textContent = `+${xp} XP`;
        document.body.appendChild(popup);

        setTimeout(() => popup.remove(), 1500);
    }

    function formatPlatformName(platform) {
        if (!platform) return 'Learning';

        const names = {
            'youtube': 'YouTube',
            'coursera': 'Coursera',
            'udemy': 'Udemy',
            'leetcode': 'LeetCode',
            'hackerrank': 'HackerRank',
            'khanacademy': 'Khan Academy',
            'codecademy': 'Codecademy',
            'freecodecamp': 'freeCodeCamp',
            'nptel': 'NPTEL',
            'swayam': 'SWAYAM',
            'unacademy': 'Unacademy',
            'byjus': 'BYJU\'S',
            'vedantu': 'Vedantu',
            'stackoverflow': 'Stack Overflow',
            'github': 'GitHub',
            'wikipedia': 'Wikipedia'
        };

        // Return mapped name or capitalize first letter
        return names[platform] || platform.charAt(0).toUpperCase() + platform.slice(1);
    }

    function getPlatformFromUrl(url) {
        try {
            const hostname = new URL(url).hostname.toLowerCase();
            // Handle common subdomains like www, m, course, etc.
            const parts = hostname.split('.');

            // If it's something like www.google.com, taking parts[1] is usually safer if length > 2
            // But for google.com, parts[0] is google.
            // Simple heuristic: take the part before the TLD (last part)

            if (parts.length > 2) {
                // e.g. www.coursera.org -> coursera
                // e.g. nptel.ac.in -> nptel (wait, ac.in is 2 parts)
                // Let's just find the most significant part.
                // Usually it's the one before the last one, unless the last one is a country code like co.uk

                // Fallback: iterate and check against common names or just take the longest part?
                // Let's stick to the previous simple logic but slightly improved
                return parts.find(p => p !== 'www' && p !== 'm' && p.length > 2) || parts[0];
            }

            return parts[0];
        } catch {
            return 'unknown';
        }
    }

    // =====================================================
    // VISIBILITY & ACTIVITY DETECTION
    // =====================================================

    function handleVisibilityChange() {
        isPageActive = !document.hidden;

        if (overlay) {
            if (isPageActive) {
                overlay.classList.remove('paused');
            } else {
                overlay.classList.add('paused');
            }
        }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Also track window focus
    window.addEventListener('focus', () => {
        isPageActive = true;
        if (overlay) overlay.classList.remove('paused');
    });

    window.addEventListener('blur', () => {
        isPageActive = false;
        if (overlay) overlay.classList.add('paused');
    });

    // =====================================================
    // TIMER & HEARTBEAT SYSTEM
    // =====================================================

    // Local timer updates the UI every second (like a real clock)
    function startLocalTimer() {
        if (timerInterval) clearInterval(timerInterval);

        timerInterval = setInterval(() => {
            if (!isTracking || !sessionStartTime) return;

            // Calculate elapsed time from session start
            const now = Date.now();
            const elapsed = Math.floor((now - sessionStartTime) / 1000);

            // Calculate XP locally (5 XP per minute)
            const calculatedXP = Math.floor(elapsed / 60) * XP_PER_MINUTE;

            // Update UI immediately
            localDuration = elapsed;
            localXP = calculatedXP;
            updateOverlayStats(localDuration, localXP);
        }, TIMER_MS);
    }

    function stopLocalTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    // Heartbeat syncs with backend every 5 seconds
    function startHeartbeat() {
        if (heartbeatInterval) clearInterval(heartbeatInterval);

        lastHeartbeat = Date.now();

        heartbeatInterval = setInterval(() => {
            if (!isTracking || !isPageActive || !isVisible) return;

            const now = Date.now();
            const elapsed = Math.floor((now - lastHeartbeat) / 1000);
            lastHeartbeat = now;

            // Get platform from URL
            const platform = getPlatformFromUrl(window.location.href);

            // Send heartbeat to service worker for backend sync
            try {
                chrome.runtime.sendMessage({
                    type: 'ACTIVITY_HEARTBEAT',
                    data: {
                        platform,
                        duration: elapsed,
                        url: window.location.href,
                        title: document.title,
                        isActive: isPageActive
                    }
                }, response => {
                    if (chrome.runtime.lastError) {
                        if (chrome.runtime.lastError.message?.includes('context invalidated')) {
                            console.log('OLM: Extension context invalidated, stopping tracker.');
                            stopHeartbeat();
                            stopLocalTimer();
                            return;
                        }
                    }

                    if (response) {
                        // Show XP popup when backend confirms XP earned
                        if (response.xpEarned > 0) {
                            showXPPopup(response.xpEarned);
                        }

                        // Sync with backend truth (but don't wait for it for UI)
                        if (response.totalXP !== undefined) {
                            localXP = response.totalXP;
                        }
                        if (response.totalDuration !== undefined) {
                            // Only update if significantly different (avoid jumps)
                            if (Math.abs(response.totalDuration - localDuration) > 5) {
                                localDuration = response.totalDuration;
                            }
                        }

                        // Update session state
                        if (currentSession) {
                            currentSession.totalDuration = response.totalDuration || localDuration;
                            currentSession.totalXP = response.totalXP || localXP;
                        }
                    }
                });
            } catch (error) {
                if (error.message?.includes('Extension context invalidated')) {
                    console.log('OLM: Extension context invalidated, stopping tracker.');
                    stopHeartbeat();
                    stopLocalTimer();
                } else {
                    console.error('OLM Heartbeat error:', error);
                }
            }
        }, HEARTBEAT_MS);
    }

    function stopHeartbeat() {
        if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
        }
    }

    // =====================================================
    // MESSAGE HANDLING
    // =====================================================

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        switch (message.type) {
            case 'TRACKING_ENABLED':
            case 'SESSION_STARTED':
                isTracking = true;
                currentSession = message.session;
                sessionStartTime = message.session?.startTime || Date.now();
                localDuration = 0;
                localXP = 0;
                lastHeartbeat = Date.now();

                // Check if should show on this page
                chrome.runtime.sendMessage({
                    type: 'GET_OVERLAY_CONFIG',
                    url: window.location.href
                }, response => {
                    if (response?.shouldShow) {
                        const platform = getPlatformFromUrl(window.location.href);
                        showOverlay(platform, true); // Active tracking state
                        startLocalTimer(); // Start the real-time timer
                        startHeartbeat(); // Start backend sync
                    }
                });
                break;

            case 'TRACKING_DISABLED':
            case 'SESSION_ENDED':
                isTracking = false;
                currentSession = null;
                sessionStartTime = null;
                stopHeartbeat();
                stopLocalTimer();

                // Switch to idle state instead of hiding completely
                if (overlay) {
                    overlay.classList.add('idle');
                }
                break;

            case 'OVERLAY_VISIBILITY':
                if (message.shouldShow) {
                    const platform = message.platform || getPlatformFromUrl(window.location.href);
                    if (message.isTracking) {
                        isTracking = true;
                        currentSession = message.session;
                        sessionStartTime = message.session?.startTime || Date.now();
                        localDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
                        localXP = Math.floor(localDuration / 60) * XP_PER_MINUTE;
                        showOverlay(platform, true);
                        startLocalTimer();
                        startHeartbeat();
                    } else {
                        showOverlay(platform, false); // Idle state
                    }
                } else {
                    hideOverlay();
                    stopHeartbeat();
                    stopLocalTimer();
                }
                break;

            case 'XP_UPDATE':
                if (isVisible) {
                    showXPPopup(message.xp);
                    localXP = message.totalXP || localXP;
                    updateOverlayStats(localDuration, localXP);
                }
                break;
        }

        sendResponse({ received: true });
        return true;
    });

    // =====================================================
    // INITIALIZATION
    // =====================================================

    function initialize() {
        // Check current tracking state
        chrome.runtime.sendMessage({
            type: 'GET_OVERLAY_CONFIG',
            url: window.location.href
        }, response => {
            if (chrome.runtime.lastError) {
                console.log('OLM: Extension context not available');
                return;
            }

            console.log('OLM Overlay Config:', response);

            // Show overlay on any educational site
            if (response?.shouldShow) {
                const platform = getPlatformFromUrl(window.location.href);
                const isTrackingActive = response?.isTracking || false;

                showOverlay(platform, isTrackingActive);

                // Only start tracking and heartbeat if session is active
                if (isTrackingActive && response.session) {
                    isTracking = true;
                    currentSession = response.session;

                    // Initialize timer from session start time
                    sessionStartTime = response.session.startTime || Date.now();
                    localDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
                    localXP = Math.floor(localDuration / 60) * XP_PER_MINUTE;

                    // Update UI immediately
                    updateOverlayStats(localDuration, localXP);

                    // Start real-time updates
                    startLocalTimer();
                    startHeartbeat();
                }
            }
        });
    }

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    console.log('OLM Tracker Content Script loaded');
})();
