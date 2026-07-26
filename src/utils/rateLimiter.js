// ============================================================
// Adaptive rate-limit delay management.
// Dynamically adjusts request spacing based on server responses.
// ============================================================

let currentDelay = 1000; // Start at 1 second
const MIN_DELAY = 800;
const MAX_DELAY = 10000;
let successStreak = 0;

// --- Global request gate ---
// With concurrency > 1, several workers can each finish their own
// "post-request" delay at nearly the same moment and then all fire
// their next request together — a burst that trips the site's rate
// limiter regardless of how conservative each individual worker is.
// requestGate() serializes *dispatch* (not the whole request) across
// every worker onto one shared timeline, spaced by currentDelay, so
// the real outgoing request rate is capped globally and reacts
// instantly (for every worker) when increaseDelay()/decreaseDelay()
// adjust the pace.
let gateChain = Promise.resolve();
let lastDispatch = 0;

function requestGate() {
    const ticket = gateChain.then(async () => {
        const wait = Math.max(0, lastDispatch + currentDelay - Date.now());
        if (wait > 0) {
            await new Promise(resolve => setTimeout(resolve, wait));
        }
        lastDispatch = Date.now();
    });
    // Keep the chain alive even if this ticket's caller throws later
    gateChain = ticket.catch(() => { });
    return ticket;
}

function decreaseDelay() {
    successStreak++;
    if (successStreak >= 5) {
        // After 5 consecutive successes, drop back to min delay quickly
        currentDelay = MIN_DELAY;
        successStreak = 0;
    } else {
        currentDelay = Math.max(MIN_DELAY, Math.floor(currentDelay * 0.75));
    }
}

function increaseDelay() {
    successStreak = 0;
    currentDelay = Math.min(MAX_DELAY, Math.floor(currentDelay * 1.8));
    console.log(`⚠️  Rate limit pressure detected. Delay increased to ${currentDelay}ms`);
}

function resetDelay() {
    currentDelay = 1000;
    successStreak = 0;
    lastDispatch = 0;
    gateChain = Promise.resolve();
}

function getDelay() {
    return currentDelay;
}

module.exports = { decreaseDelay, increaseDelay, resetDelay, getDelay, requestGate };