// Get blocked URL from query params
const params = new URLSearchParams(window.location.search);
const blockedUrl = params.get('url') || 'Unknown';
document.getElementById('blocked-url').textContent = blockedUrl;

// Timer
let startTime = Date.now();

// Try to get session start from storage
chrome.storage.local.get(['currentSession'], (result) => {
    if (result.currentSession?.startTime) {
        startTime = result.currentSession.startTime;
    }
    updateTimer();
});

function updateTimer() {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const hours = Math.floor(elapsed / 3600);
    const minutes = Math.floor((elapsed % 3600) / 60);
    const seconds = elapsed % 60;

    document.getElementById('timer').textContent =
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

setInterval(updateTimer, 1000);
