// ============================================================
// Persistent JSON cache for scraped stock data.
// Loads from and saves to cache.json on disk.
// ============================================================

const fs = require('fs');
const path = require('path');

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CACHE_FILE = path.join(__dirname, '..', '..', 'cache.json');

function loadPersistentCache() {
    try {
        if (fs.existsSync(CACHE_FILE)) {
            const raw = fs.readFileSync(CACHE_FILE, 'utf-8');
            const entries = JSON.parse(raw);
            console.log(`Loaded ${entries.length} entries from persistent cache.`);
            return new Map(entries);
        }
    } catch (err) {
        console.warn('Failed to load persistent cache, starting fresh:', err.message);
    }
    return new Map();
}

function savePersistentCache(cache) {
    try {
        const existing = loadPersistentCache();
        for (const [key, value] of cache.entries()) {
            existing.set(key, value);
        }
        fs.writeFileSync(CACHE_FILE, JSON.stringify([...existing.entries()]), 'utf-8');
    } catch (err) {
        console.warn('Failed to save persistent cache:', err.message);
    }
}

module.exports = { CACHE_TTL_MS, CACHE_FILE, loadPersistentCache, savePersistentCache };
