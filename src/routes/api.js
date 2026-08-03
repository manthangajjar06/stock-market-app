// ============================================================
// Express API routes for the stock screener.
// ============================================================

const express = require('express');
const multer = require('multer');
const xlsx = require('xlsx');
const crypto = require('crypto');
const fs = require('fs');

const scraper = require('../services/scraper');
const { getNifty100Symbols } = require('../services/nifty');
const { loadPersistentCache, savePersistentCache, CACHE_FILE, CACHE_TTL_MS } = require('../services/cache');

const router = express.Router();
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

function handleUpload(req, res, next) {
    upload.single('file')(req, res, (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE' || err instanceof multer.MulterError) {
                return res.status(400).json({ error: 'File too large (max 5MB).' });
            }
            return res.status(400).json({ error: err.message || 'File upload error' });
        }
        next();
    });
}

// Session isolation middleware
router.use((req, res, next) => {
    let sessionId;
    if (req.headers['x-session-id']) {
        sessionId = String(req.headers['x-session-id']).trim();
    } else if (req.query && req.query.sessionId) {
        sessionId = String(req.query.sessionId).trim();
    } else if (req.headers.cookie) {
        const match = req.headers.cookie.match(/(?:^|;\s*)sessionId=([^;]+)/);
        if (match) {
            sessionId = decodeURIComponent(match[1]);
        }
    }
    if (!sessionId) {
        sessionId = crypto.randomUUID();
        res.cookie('sessionId', sessionId, { httpOnly: true, sameSite: 'none', secure: true, path: '/' });
    }
    req.sessionId = sessionId;
    next();
});

// In-memory stores
const jobs = new Map(); // jobId -> { symbols, filters, sessionId, createdAt }
const sessionCaches = new Map(); // sessionId -> Map<symbol, stockData>

function getSessionCache(sessionId) {
    if (!sessionCaches.has(sessionId)) {
        sessionCaches.set(sessionId, new Map());
    }
    return sessionCaches.get(sessionId);
}

// Periodically clean up orphaned jobs older than 10 minutes
const JOB_TTL_MS = 10 * 60 * 1000;
const jobSweepInterval = setInterval(() => {
    const now = Date.now();
    for (const [jobId, job] of jobs.entries()) {
        if (now - job.createdAt > JOB_TTL_MS) {
            jobs.delete(jobId);
        }
    }
}, 5 * 60 * 1000);
if (jobSweepInterval.unref) jobSweepInterval.unref();

const sanitizeSymbol = (s) => String(s).trim().toUpperCase().replace(/[^A-Z0-9&\-.]/g, '');

// --- POST /api/scrape ---
router.post('/api/scrape', handleUpload, async (req, res) => {
    try {
        let symbols = [];
        let filters = ['Government of Singapore', 'Europacific Growth Fund', 'Goldman Sachs']; // Defaults

        if (req.body.filters) {
            filters = JSON.parse(req.body.filters);
        }

        if (req.body.useNifty100 === 'true') {
            symbols = await getNifty100Symbols();
        } else if (req.file) {
            const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
            // Skip header row (row 0)
            symbols = data.slice(1).map(row => row[0]).filter(Boolean).map(sanitizeSymbol).filter(Boolean);
        } else if (req.body.symbols) {
            symbols = req.body.symbols
                .split(/[\n,]+/)
                .map(sanitizeSymbol)
                .filter(Boolean);
        } else {
            return res.status(400).json({ error: 'No symbols provided.' });
        }

        if (symbols.length === 0) {
            return res.status(400).json({ error: 'No valid symbols found.' });
        }

        // Remove duplicates
        symbols = [...new Set(symbols)];

        if (symbols.length > 200) {
            return res.status(400).json({ error: 'Max 200 symbols allowed per request.' });
        }

        const jobId = crypto.randomUUID();
        jobs.set(jobId, { symbols, filters, sessionId: req.sessionId, createdAt: Date.now() });

        res.json({ jobId, sessionId: req.sessionId });

    } catch (error) {
        console.error('Error initiating job:', error);
        res.status(500).json({ error: error.message || 'Failed to initiate job' });
    }
});

// --- GET /api/stream/:jobId (Server-Sent Events) ---
router.get('/api/stream/:jobId', async (req, res) => {
    const jobId = req.params.jobId;
    const job = jobs.get(jobId);

    if (!job || job.sessionId !== req.sessionId) {
        return res.status(404).json({ error: 'Job not found' });
    }

    // Set SSE headers & socket options
    if (res.socket) {
        res.socket.setNoDelay(true);
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const { symbols, filters } = job;
    const sessionCache = getSessionCache(req.sessionId);
    let processed = 0;
    const total = symbols.length;
    const startTime = Date.now();

    // 15-second SSE heartbeat comment to prevent client timeout
    const heartbeatInterval = setInterval(() => {
        try {
            res.write(': ping\n\n');
        } catch (e) {
            // Ignore write errors if socket is closing
        }
    }, 15000);

    let clientDisconnected = false;
    req.on('close', () => {
        clearInterval(heartbeatInterval);
        if (processed < total) {
            clientDisconnected = true;
            console.log(`[SSE DISCONNECT] Client disconnected mid-job ${jobId}. Processed: ${processed}/${total}`);
        }
    });

    // Callback function to emit events
    const onProgress = (symbolData, statusMsg) => {
        processed++;
        res.write(`event: progress\n`);
        res.write(`data: ${JSON.stringify({
            processed,
            total,
            symbol: symbolData ? symbolData.symbol : 'Unknown',
            statusMsg
        })}\n\n`);

        if (symbolData && symbolData.matched) {
            res.write(`event: result\n`);
            res.write(`data: ${JSON.stringify(symbolData)}\n\n`);
        }

        if (symbolData && symbolData.error) {
            res.write(`event: scrape_error\n`);
            res.write(`data: ${JSON.stringify({
                symbol: symbolData.symbol,
                errorMsg: symbolData.errorMsg || 'Unknown error'
            })}\n\n`);
        }
    };

    try {
        await scraper.scrapeStocksStream(symbols, filters, sessionCache, onProgress);

        if (!clientDisconnected) {
            console.log(`[SSE COMPLETE] Job ${jobId} finished successfully in ${Date.now() - startTime}ms. Total: ${total}`);
        }
        res.write(`event: complete\n`);
        res.write(`data: ${JSON.stringify({ message: 'Done', totalTime: Date.now() - startTime })}\n\n`);
    } catch (error) {
        console.error('Error during scraping stream:', error);
        res.write(`event: error\n`);
        res.write(`data: ${JSON.stringify({ message: error.message })}\n\n`);
    } finally {
        clearInterval(heartbeatInterval);
        // Ensure any cache entries accumulated since the last periodic
        // flush inside scrapeStocksStream are persisted, even if the
        // stream ended early (client disconnect, thrown error, etc.)
        savePersistentCache(sessionCache);
        res.end();
        jobs.delete(jobId);
    }
});

// --- GET /api/results ---
router.get('/api/results', (req, res) => {
    const sessionCache = getSessionCache(req.sessionId);
    const matchedStocks = [];
    const now = Date.now();
    for (const [symbol, data] of sessionCache.entries()) {
        if (data && data.matched && (now - data.timestamp < CACHE_TTL_MS)) {
            matchedStocks.push(data);
        }
    }
    res.json(matchedStocks);
});

// --- POST /api/clear-cache ---
router.post('/api/clear-cache', (req, res) => {
    const sessionCache = getSessionCache(req.sessionId);
    sessionCache.clear();
    res.json({ message: 'Cache cleared successfully' });
});

// --- GET /api/us-market ---
let usMarketCache = {
    data: null,
    timestamp: 0
};
const US_MARKET_CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

router.get('/api/us-market', async (req, res) => {
    try {
        const now = Date.now();
        if (usMarketCache.data && (now - usMarketCache.timestamp < US_MARKET_CACHE_DURATION_MS)) {
            return res.json(usMarketCache.data);
        }

        const url = 'https://screener-facade.tradingview.com/screener-facade/api/v1/screener-table/scan?table_id=sector_and_industry.sector&version=58&columnset_id=overview&market=america';
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'accept-language': 'en-US,en;q=0.5',
                'content-type': 'text/plain;charset=UTF-8',
                'Origin': 'https://in.tradingview.com',
                'Referer': 'https://in.tradingview.com/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            body: JSON.stringify({
                lang: 'en',
                range: [0, 20],
                sort: {
                    sortBy: { id: 'MarketCap', params: {} },
                    sortOrder: 'desc',
                    nullsFirst: false
                },
                scanner_product_label: 'markets-screener'
            })
        });

        if (!response.ok) {
            throw new Error(`TradingView HTTP ${response.status}`);
        }

        const json = await response.json();
        if (!json || !json.data) {
            throw new Error('Invalid response structure from TradingView');
        }

        const sectorCol = json.data.find(c => c.id === 'TickerLinkSector');
        const changeCol = json.data.find(c => c.id === 'Change');
        const mcapCol = json.data.find(c => c.id === 'MarketCap');

        if (!sectorCol || !changeCol) {
            throw new Error('Missing sector or change columns in TradingView response');
        }

        let totalMcap = 0;
        let weightedChangeSum = 0;

        const sectors = sectorCol.rawValues.map((sectorObj, idx) => {
            const name = (sectorObj && (sectorObj.description_en || sectorObj.description)) || 'Unknown Sector';
            const change = changeCol.rawValues[idx] !== undefined ? changeCol.rawValues[idx] : 0;
            const mcap = mcapCol && mcapCol.rawValues[idx] ? mcapCol.rawValues[idx] : 0;

            if (mcap && change !== null && change !== undefined) {
                totalMcap += mcap;
                weightedChangeSum += (change * mcap);
            }

            return {
                name,
                change: change !== null ? change : 0
            };
        });

        const marketChange = totalMcap > 0 ? (weightedChangeSum / totalMcap) : 0;

        usMarketCache.data = {
            marketChange,
            sectors
        };
        usMarketCache.timestamp = now;

        return res.json(usMarketCache.data);
    } catch (error) {
        console.error('Error fetching US market data:', error.message);
        if (usMarketCache.data) {
            console.warn('Serving stale US market cache after fetch error');
            return res.json(usMarketCache.data);
        }
        res.status(500).json({ error: 'Failed to fetch US market data' });
    }
});

// --- GET /api/sg-market ---
let sgMarketCache = {
    data: null,
    timestamp: 0
};
const SG_MARKET_CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

router.get('/api/sg-market', async (req, res) => {
    try {
        const now = Date.now();
        if (sgMarketCache.data && (now - sgMarketCache.timestamp < SG_MARKET_CACHE_DURATION_MS)) {
            return res.json(sgMarketCache.data);
        }

        const url = 'https://screener-facade.tradingview.com/screener-facade/api/v1/screener-table/scan?table_id=sector_and_industry.sector&version=58&columnset_id=overview&market=singapore';
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'accept-language': 'en-US,en;q=0.5',
                'content-type': 'text/plain;charset=UTF-8',
                'Origin': 'https://in.tradingview.com',
                'Referer': 'https://in.tradingview.com/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            body: JSON.stringify({
                lang: 'en',
                range: [0, 20],
                sort: {
                    sortBy: { id: 'MarketCap', params: {} },
                    sortOrder: 'desc',
                    nullsFirst: false
                },
                scanner_product_label: 'markets-screener'
            })
        });

        if (!response.ok) {
            throw new Error(`TradingView SG HTTP ${response.status}`);
        }

        const json = await response.json();
        if (!json || !json.data) {
            throw new Error('Invalid response structure from TradingView SG');
        }

        const sectorCol = json.data.find(c => c.id === 'TickerLinkSector');
        const changeCol = json.data.find(c => c.id === 'Change');
        const mcapCol = json.data.find(c => c.id === 'MarketCap');

        if (!sectorCol || !changeCol) {
            throw new Error('Missing sector or change columns in TradingView SG response');
        }

        let totalMcap = 0;
        let weightedChangeSum = 0;

        const sectors = sectorCol.rawValues.map((sectorObj, idx) => {
            const name = (sectorObj && (sectorObj.description_en || sectorObj.description)) || 'Unknown Sector';
            const change = changeCol.rawValues[idx] !== undefined ? changeCol.rawValues[idx] : 0;
            const mcap = mcapCol && mcapCol.rawValues[idx] ? mcapCol.rawValues[idx] : 0;

            if (mcap && change !== null && change !== undefined) {
                totalMcap += mcap;
                weightedChangeSum += (change * mcap);
            }

            return {
                name,
                change: change !== null ? change : 0
            };
        });

        const marketChange = totalMcap > 0 ? (weightedChangeSum / totalMcap) : 0;

        sgMarketCache.data = {
            marketChange,
            sectors
        };
        sgMarketCache.timestamp = now;

        return res.json(sgMarketCache.data);
    } catch (error) {
        console.error('Error fetching SG market data:', error.message);
        if (sgMarketCache.data) {
            console.warn('Serving stale SG market cache after fetch error');
            return res.json(sgMarketCache.data);
        }
        res.status(500).json({ error: 'Failed to fetch SG market data' });
    }
});

module.exports = router;