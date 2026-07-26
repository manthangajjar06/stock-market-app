// ============================================================
// Stock scraper — fetches data from Screener.in.
// Uses Axios + Cheerio for fast HTTP-based scraping (~8-10x
// faster than the old Playwright browser-based approach).
// ============================================================

const cheerio = require('cheerio');
const { axiosInstance, getRandomUserAgent, randomDelay } = require('../utils/httpClient');
const { decreaseDelay, increaseDelay, resetDelay, getDelay, requestGate } = require('../utils/rateLimiter');
const { pLimit } = require('../utils/concurrency');
const { CACHE_TTL_MS, loadPersistentCache, savePersistentCache } = require('./cache');

// Number of symbols scraped in parallel. Real request pacing is handled
// globally by requestGate() in rateLimiter.js (every outgoing request,
// from every worker, waits its turn on one shared timeline spaced by the
// adaptive delay) — concurrency here just lets workers overlap latency
// (connection setup, cheerio parsing) while that gate does the actual
// rate limiting. Testing against screener.in showed 4 *independent*
// workers pacing themselves caused request bursts and constant 429s, so
// keep this modest; 2-3 is a safe ceiling now that pacing is global.
const CONCURRENCY_LIMIT = 2;

// --- Single Stock Scraper ---

async function scrapeSingleStock(symbol, filters) {
    const url = `https://www.screener.in/company/${encodeURIComponent(symbol)}/`;
    let retries = 3;

    while (retries > 0) {
        try {
            await requestGate();
            const response = await axiosInstance.get(url, {
                headers: {
                    'User-Agent': getRandomUserAgent(),
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Accept-Encoding': 'gzip, deflate, br',
                    'Connection': 'keep-alive',
                    'Cache-Control': 'no-cache',
                },
                timeout: 20000,
                decompress: true,
            });

            const html = response.data;

            // Check for rate limiting in the response body
            if (typeof html === 'string' &&
                (html.toLowerCase().includes('too many requests') ||
                    html.toLowerCase().includes('rate limit'))) {
                console.log(`⚠️  Rate limited for ${symbol}. Backing off...`);
                increaseDelay();
                retries--;
                // No extra sleep here — increaseDelay() already raised the
                // shared delay that requestGate() enforces before the next
                // dispatch (this retry included), so an additional sleep on
                // top of that would double-count the backoff.
                continue;
            }

            // Parse HTML with Cheerio
            const $ = cheerio.load(html);

            // --- Market Cap ---
            let marketCap = 'N/A';
            let marketCapRaw = 0;
            const mcapText = $('#top-ratios li:contains("Market Cap") span.number').first().text().trim();
            if (mcapText) {
                marketCap = mcapText;
                marketCapRaw = parseFloat(mcapText.replace(/,/g, '')) || 0;
            }

            // --- Shareholding ---
            let fiiPercent = 'N/A';
            let diiPercent = 'N/A';
            let govtPercent = 'N/A';
            let publicPercent = 'N/A';
            let promoterPercent = 'N/A';
            let fiiPercentRaw = 0;
            let fiiInvestors = [];

            const shareholdingSection = $('#shareholding');
            if (shareholdingSection.length > 0) {
                shareholdingSection.find('tr').each((i, row) => {
                    const rowText = $(row).text().trim();
                    const cells = $(row).find('td');
                    if (cells.length > 1) {
                        const val = $(cells[cells.length - 1]).text().trim();

                        if (rowText.includes('Promoter')) {
                            promoterPercent = val;
                        } else if (rowText.includes('FII')) {
                            fiiPercent = val;
                            fiiPercentRaw = parseFloat(fiiPercent) || 0;
                        } else if (rowText.includes('DII')) {
                            diiPercent = val;
                        } else if (rowText.includes('Government') || rowText.includes('Govt')) {
                            govtPercent = val;
                        } else if (rowText.includes('Public')) {
                            publicPercent = val;
                        }
                    }
                });

                // Only fetch detailed FII investors if FII percentage is greater than 0
                const companyId = $('[data-company-id]').attr('data-company-id');
                if (companyId && fiiPercentRaw > 0) {
                    let fiiRes;
                    let innerRetries = 3;
                    while (innerRetries > 0) {
                        try {
                            await requestGate();
                            const fiiUrl = `https://www.screener.in/api/3/${companyId}/investors/foreign_institutions/quarterly/`;
                            fiiRes = await axiosInstance.get(fiiUrl, {
                                headers: {
                                    'User-Agent': getRandomUserAgent(),
                                    'Accept': 'application/json'
                                },
                                timeout: 10000
                            });
                            break; // Success, break retry loop
                        } catch (err) {
                            innerRetries--;
                            if (err.response && err.response.status === 429) {
                                console.log(`🚫 Inner API HTTP 429 for ${symbol}. Retrying API call...`);
                                increaseDelay();
                                if (innerRetries > 0) {
                                    continue;
                                }
                            }
                            if (innerRetries === 0) {
                                throw err; // Escalate to outer retry loop
                            }
                            await new Promise(resolve => setTimeout(resolve, 800));
                        }
                    }

                    // The response is a JSON object where keys are investor names
                    if (fiiRes && fiiRes.data && typeof fiiRes.data === 'object') {
                        const investorNameList = Object.keys(fiiRes.data).map(n => n.toLowerCase());
                        const foundTargets = filters.filter(target => {
                            const t = target.toLowerCase().trim();
                            return investorNameList.some(name => name.includes(t));
                        });
                        if (foundTargets.length > 0) {
                            fiiInvestors = foundTargets;
                        }
                    }
                }
            }

            // Success — reduce delay
            decreaseDelay();

            return {
                symbol,
                marketCap,
                marketCapRaw,
                fiiPercent,
                fiiPercentRaw,
                diiPercent,
                govtPercent,
                publicPercent,
                promoterPercent,
                matched: fiiInvestors.length > 0,
                fiiInvestorsFound: fiiInvestors.join(', '),
                timestamp: Date.now()
            };

        } catch (err) {
            retries--;

            // Handle HTTP 429 specifically
            if (err.response && err.response.status === 429) {
                console.log(`🚫 HTTP 429 for ${symbol}. Aggressive backoff...`);
                increaseDelay();
                // No extra sleep — requestGate() already enforces the
                // raised delay before the next dispatch (see note above).
                if (retries > 0) {
                    continue;
                }
            }

            // Handle other HTTP errors
            if (err.response && err.response.status === 404) {
                console.warn(`Symbol not found on Screener: ${symbol}`);
                return { symbol, error: true, matched: false, errorMsg: 'Symbol not found' };
            }

            if (retries === 0) {
                console.error(`❌ Error scraping ${symbol} after retries:`, err.message);
                return { symbol, error: true, matched: false, errorMsg: err.message };
            }

            // Generic backoff before retry
            await new Promise(resolve => setTimeout(resolve, randomDelay(1500, 3000)));
        }
    }
}

// --- Stream Scraper (main entry point) ---

async function scrapeStocksStream(symbols, filters, cache, onProgress) {
    const startTime = Date.now();
    let cacheHits = 0;
    let freshScrapes = 0;
    let errorCount = 0;

    console.log(`\n🚀 Starting HTTP scrape for ${symbols.length} symbols with filters:`, filters);
    console.log(`   Engine: Axios + Cheerio (no browser), Concurrency: ${CONCURRENCY_LIMIT}`);

    // Merge persistent cache for symbols in the current request into the in-memory session cache
    const persistentCache = loadPersistentCache();
    for (const symbol of symbols) {
        if (!cache.has(symbol) && persistentCache.has(symbol)) {
            cache.set(symbol, persistentCache.get(symbol));
        }
    }

    // Reset adaptive delay for each new job
    resetDelay();

    const limit = pLimit(CONCURRENCY_LIMIT);

    // Batch persistent cache writes instead of writing to disk after every
    // symbol (which stringifies + syncs the *entire* cache each time and
    // gets slower as the cache grows). Flush every FLUSH_EVERY fresh scrapes,
    // plus a final flush at the end and on error (handled by caller's finally).
    const FLUSH_EVERY = 10;
    let sinceLastFlush = 0;

    const promises = symbols.map(symbol => limit(async () => {
        // Check cache first
        const cachedData = cache.get(symbol);
        if (cachedData && (Date.now() - cachedData.timestamp < CACHE_TTL_MS)) {
            console.log(`📦 Cache hit for ${symbol}`);
            cacheHits++;
            onProgress(cachedData, 'Cached');
            return;
        }

        // Scrape the stock (pacing happens inside, via requestGate(),
        // right before each real HTTP call — not here)
        const result = await scrapeSingleStock(symbol, filters);

        if (result && !result.error) {
            freshScrapes++;
            cache.set(symbol, result);
            sinceLastFlush++;
            if (sinceLastFlush >= FLUSH_EVERY) {
                savePersistentCache(cache);
                sinceLastFlush = 0;
            }
        } else {
            errorCount++;
        }

        onProgress(result, result && result.matched ? 'Matched' : 'Processed');
    }));

    // Wait for all concurrent operations to finish
    await Promise.all(promises);

    // Persist cache to disk after the job completes (covers any entries
    // accumulated since the last periodic flush)
    savePersistentCache(cache);

    const elapsed = Date.now() - startTime;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = ((elapsed % 60000) / 1000).toFixed(1);

    console.log(`\n✅ Scrape complete. Cache saved with ${cache.size} entries.`);
    console.log(`⏱️  Total time: ${minutes}m ${seconds}s`);
    console.log(`   📦 Cache hits: ${cacheHits} | 🌐 Fresh scrapes: ${freshScrapes} | ❌ Errors: ${errorCount}`);
}

module.exports = { scrapeStocksStream };