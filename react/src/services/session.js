// ============================================================
// Session Management Service for Web App
// Generates and persists a stable session UUID in localStorage
// so that cross-origin API and EventSource calls share the exact
// same session ID even when third-party cookies are blocked by browsers.
// ============================================================

const SESSION_STORAGE_KEY = 'STOCK_SCREENER_SESSION_ID';

let cachedSessionId = null;

/**
 * Returns the active session ID, generating and persisting a new one if not present.
 * @returns {string} The UUID session identifier
 */
export function getSessionId() {
    if (cachedSessionId) {
        return cachedSessionId;
    }

    try {
        const storedId = localStorage.getItem(SESSION_STORAGE_KEY);
        if (storedId && typeof storedId === 'string' && storedId.trim().length > 0) {
            cachedSessionId = storedId.trim();
            return cachedSessionId;
        }
    } catch (err) {
        console.warn('localStorage read failed for sessionId:', err);
    }

    // Generate a secure UUID v4 or random fallback
    let newId;
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        newId = crypto.randomUUID();
    } else {
        newId = 'sess_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
    }

    cachedSessionId = newId;

    try {
        localStorage.setItem(SESSION_STORAGE_KEY, newId);
    } catch (err) {
        console.warn('localStorage write failed for sessionId:', err);
    }

    return cachedSessionId;
}

/**
 * Helper to produce standard headers for all outgoing fetch requests.
 * @param {Object} [customHeaders={}] - Additional headers to merge
 * @returns {Object} Headers object containing x-session-id
 */
export function getApiHeaders(customHeaders = {}) {
    return {
        'x-session-id': getSessionId(),
        ...customHeaders
    };
}
