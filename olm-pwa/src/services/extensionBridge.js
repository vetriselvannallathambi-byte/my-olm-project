// =====================================================
// EXTENSION COMMUNICATION SERVICE
// Bridge between PWA and browser extension
// Uses window.postMessage to communicate with content script
// =====================================================

let extensionReady = false;
let pendingRequests = new Map();
let requestCounter = 0;

// Listen for extension responses
if (typeof window !== 'undefined') {
    window.addEventListener('message', (event) => {
        if (event.source !== window) return;

        const message = event.data;
        if (!message || message.source !== 'olm-extension') return;

        // Extension ready notification
        if (message.type === 'OLM_EXTENSION_READY') {
            console.log('OLM Extension connected!');
            extensionReady = true;
            return;
        }

        // Handle responses
        if (message.type?.endsWith('_RESPONSE')) {
            const requestId = message.requestId;
            if (pendingRequests.has(requestId)) {
                const { resolve, reject } = pendingRequests.get(requestId);
                pendingRequests.delete(requestId);

                if (message.error) {
                    reject(new Error(message.error));
                } else {
                    resolve(message.response);
                }
            }
        }
    });
}

/**
 * Send message to extension via content script bridge
 */
function sendToExtension(type, data = {}, url = null) {
    return new Promise((resolve, reject) => {
        const requestId = ++requestCounter;

        // Store pending request
        pendingRequests.set(requestId, { resolve, reject });

        // Send message to content script
        window.postMessage({
            type: type,
            source: 'olm-pwa',
            requestId: requestId,
            data: data,
            url: url
        }, '*');

        // Timeout after 3 seconds
        setTimeout(() => {
            if (pendingRequests.has(requestId)) {
                pendingRequests.delete(requestId);
                reject(new Error('Request timeout'));
            }
        }, 3000);
    });
}

/**
 * Check if extension is installed
 */
export function isExtensionInstalled() {
    return new Promise((resolve) => {
        // Check for global flag set by content script
        if (window.__OLM_EXTENSION_INSTALLED__) {
            resolve(true);
            return;
        }

        // Also try sending a ping
        sendToExtension('PING')
            .then(() => resolve(true))
            .catch(() => resolve(false));

        // Fallback timeout
        setTimeout(() => resolve(extensionReady), 500);
    });
}

/**
 * Notify extension of auth state change
 */
export async function notifyExtensionAuthChange(event, session, user) {
    try {
        await sendToExtension('AUTH_UPDATE', {
            event,
            session: session ? { access_token: session.access_token } : null,
            user: user ? {
                id: user.id,
                email: user.email,
                user_metadata: user.user_metadata
            } : null,
            config: {
                supabaseUrl: process.env.REACT_APP_SUPABASE_URL,
                supabaseKey: process.env.REACT_APP_SUPABASE_ANON_KEY
            }
        });
        return true;
    } catch (error) {
        console.log('Extension not available:', error.message);

        // Fallback: Store in localStorage
        const authData = {
            event,
            user: user ? {
                id: user.id,
                email: user.email,
                user_metadata: user.user_metadata
            } : null,
            session: session ? { access_token: session.access_token } : null,
            timestamp: Date.now()
        };
        localStorage.setItem('olm_auth_state', JSON.stringify(authData));
        return false;
    }
}

/**
 * Get tracking state from extension
 */
export async function getExtensionTrackingState() {
    try {
        return await sendToExtension('GET_TRACKING_STATE');
    } catch {
        return null;
    }
}

/**
 * Start a study session via extension
 */
export async function startStudySession() {
    try {
        return await sendToExtension('START_SESSION');
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * End current study session via extension
 */
export async function endStudySession() {
    try {
        return await sendToExtension('END_SESSION');
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get current session status from extension
 */
export async function getSessionStatus() {
    const state = await getExtensionTrackingState();
    if (!state) {
        return {
            isConnected: false,
            isSessionActive: false,
            session: null,
            blockedCount: 0
        };
    }

    return {
        isConnected: true,
        isStudent: state.isStudent,
        isSessionActive: state.isSessionActive,
        session: state.session,
        blockedCount: state.blockedCount || 0
    };
}

export default {
    notifyExtensionAuthChange,
    isExtensionInstalled,
    getExtensionTrackingState,
    startStudySession,
    endStudySession,
    getSessionStatus
};
