// =====================================================
// OLM EXTENSION - POPUP SCRIPT
// Shows tracking status based on user role
// =====================================================

const APP_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', async () => {
    await initializePopup();
});

async function initializePopup() {
    const content = document.getElementById('content');

    try {
        // Get tracking state from service worker
        const response = await chrome.runtime.sendMessage({ type: 'GET_TRACKING_STATE' });

        if (response && response.user) {
            renderLoggedIn(content, response);
        } else {
            renderNotLoggedIn(content);
        }
    } catch (error) {
        console.error('Error getting state:', error);
        renderNotLoggedIn(content);
    }
}

function renderLoggedIn(container, state) {
    const { user, session, isSessionActive } = state;
    const isTracking = isSessionActive; // Alias for compatibility
    const role = user?.user_metadata?.role || 'student';
    const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'User';
    const isStudent = role === 'student';

    container.innerHTML = `
        <div class="user-info">
            <div class="user-avatar">${displayName[0]?.toUpperCase() || '?'}</div>
            <div class="user-details">
                <h3>${displayName}</h3>
                <p>${user?.email || ''}</p>
            </div>
        </div>
        
        <div class="status-card ${isTracking ? 'active' : 'inactive'}">
            <div class="status-header">
                <div class="status-dot ${isTracking ? 'active' : ''}"></div>
                <span class="status-label">${isTracking ? 'Tracking Active' : 'Tracking Inactive'}</span>
                <span class="status-role ${role}">${role}</span>
            </div>
            
            ${!isStudent ? `
                <div class="tracking-disabled">
                    <p>⚠️ Tracking is only enabled for student accounts</p>
                </div>
            ` : ''}
            
            ${isTracking && session ? `
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="stat-value time" id="session-time">${formatDuration(session.totalDuration || 0)}</div>
                        <div class="stat-label">Session Time</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value xp" id="session-xp">${session.totalXP || 0}</div>
                        <div class="stat-label">XP Earned</div>
                    </div>
                </div>
            ` : ''}
        </div>
        
        <div class="actions">
            <button class="btn btn-primary" id="open-dashboard">
                📊 Open Dashboard
            </button>
            <button class="btn btn-secondary" id="logout-btn">
                🚪 Sign Out
            </button>
        </div>
    `;

    // Event listeners
    document.getElementById('open-dashboard').addEventListener('click', () => {
        chrome.tabs.create({ url: APP_URL });
    });

    document.getElementById('logout-btn').addEventListener('click', async () => {
        // Notify service worker
        await chrome.runtime.sendMessage({
            type: 'AUTH_UPDATE',
            data: { event: 'SIGNED_OUT' }
        });

        // Clear storage
        await chrome.storage.local.remove(['user', 'authToken', 'currentSession']);

        // Reload popup
        window.location.reload();
    });

    // Update stats periodically if tracking
    if (isTracking) {
        setInterval(async () => {
            const response = await chrome.runtime.sendMessage({ type: 'GET_TRACKING_STATE' });
            if (response?.session) {
                const timeEl = document.getElementById('session-time');
                const xpEl = document.getElementById('session-xp');
                if (timeEl) timeEl.textContent = formatDuration(response.session.totalDuration || 0);
                if (xpEl) xpEl.textContent = response.session.totalXP || 0;
            }
        }, 5000);
    }
}

function renderNotLoggedIn(container) {
    container.innerHTML = `
        <div class="not-logged-in">
            <h2>👋 Welcome to OLM!</h2>
            <p>Sign in to start tracking your learning journey.</p>
            <button class="btn btn-primary" id="login-btn">
                🔑 Sign In
            </button>
        </div>
    `;

    document.getElementById('login-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: APP_URL + '/login' });
    });
}

function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
