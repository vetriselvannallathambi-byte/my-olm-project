// =====================================================
// PWA BRIDGE - Content Script for localhost
// Bridges communication between PWA and extension
// =====================================================

(function () {
    'use strict';

    console.log('OLM PWA Bridge loaded');

    // Listen for messages from the PWA page
    window.addEventListener('message', async (event) => {
        // Only accept messages from same origin
        if (event.source !== window) return;

        const message = event.data;

        // Check if it's an OLM message
        if (!message || !message.type || !message.source || message.source !== 'olm-pwa') {
            return;
        }

        console.log('PWA Bridge received:', message.type);

        try {
            // Forward to service worker
            const response = await chrome.runtime.sendMessage({
                type: message.type,
                data: message.data,
                url: message.url
            });

            // Send response back to PWA
            window.postMessage({
                type: message.type + '_RESPONSE',
                source: 'olm-extension',
                requestId: message.requestId,
                response: response
            }, '*');
        } catch (error) {
            // Handle context invalidation (extension reloaded/updated)
            const isContextInvalidated = error.message.includes('Extension context invalidated');

            if (isContextInvalidated) {
                console.warn('OLM Extension context invalidated. Please reload the page.');
            } else {
                console.error('PWA Bridge error:', error);
            }

            window.postMessage({
                type: message.type + '_RESPONSE',
                source: 'olm-extension',
                requestId: message.requestId,
                error: isContextInvalidated ? 'EXTENSION_CONTEXT_INVALIDATED' : error.message
            }, '*');
        }
    });

    // Notify PWA that extension is connected
    window.postMessage({
        type: 'OLM_EXTENSION_READY',
        source: 'olm-extension'
    }, '*');

})();
