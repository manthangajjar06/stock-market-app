// ============================================================
// Nifty 100 index constituent downloader.
// Fetches the CSV list from NSE and caches it for 24 hours.
// ============================================================

const https = require('https');
const fs = require('fs');
const path = require('path');

const NIFTY100_FILE = path.join(__dirname, '..', '..', 'nifty100.csv');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function parseCsvSymbols(csvContent) {
    const lines = csvContent.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return [];

    const headerParts = lines[0].split(',').map(h => h.replace(/"/g, '').trim().toLowerCase());
    const symbolIndex = headerParts.indexOf('symbol');

    if (symbolIndex === -1) {
        throw new Error("Nifty100 CSV format changed: 'Symbol' column not found");
    }

    const symbols = [];
    for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length > symbolIndex) {
            const sym = parts[symbolIndex].replace(/"/g, '').trim().toUpperCase();
            if (sym) symbols.push(sym);
        }
    }
    return symbols;
}

async function getNifty100Symbols() {
    const now = Date.now();

    // Check if local file exists and is less than 24h old
    if (fs.existsSync(NIFTY100_FILE)) {
        try {
            const stat = fs.statSync(NIFTY100_FILE);
            if (now - stat.mtimeMs < CACHE_TTL_MS) {
                const localContent = fs.readFileSync(NIFTY100_FILE, 'utf-8');
                const symbols = parseCsvSymbols(localContent);
                if (symbols.length > 0) {
                    console.log(`Loaded ${symbols.length} Nifty 100 symbols from local CSV file.`);
                    return symbols;
                }
            }
        } catch (err) {
            console.warn('Failed to read local Nifty 100 CSV file:', err.message);
        }
    }

    // Download from NSE and save locally
    return new Promise((resolve, reject) => {
        const options = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
            }
        };
        https.get('https://www.niftyindices.com/IndexConstituent/ind_nifty100list.csv', options, (res) => {
            if (res.statusCode !== 200) {
                // If network fails but local file exists, fallback to local file
                if (fs.existsSync(NIFTY100_FILE)) {
                    try {
                        const localContent = fs.readFileSync(NIFTY100_FILE, 'utf-8');
                        const symbols = parseCsvSymbols(localContent);
                        if (symbols.length > 0) {
                            console.log(`HTTP ${res.statusCode} from NSE, fallback to local Nifty 100 CSV.`);
                            return resolve(symbols);
                        }
                    } catch (err) {
                        console.warn('Failed to parse local Nifty 100 CSV on non-200 fallback:', err.message);
                    }
                }
                reject(new Error(`Failed to download Nifty 100 CSV: HTTP Status ${res.statusCode}`));
                return;
            }
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    // Write to local disk
                    fs.writeFileSync(NIFTY100_FILE, data, 'utf-8');
                    console.log('Successfully saved Nifty 100 CSV locally to disk.');
                } catch (err) {
                    console.warn('Could not save Nifty 100 CSV to disk:', err.message);
                }

                try {
                    const symbols = parseCsvSymbols(data);
                    resolve(symbols);
                } catch (err) {
                    console.warn('Failed to parse downloaded Nifty 100 CSV:', err.message);
                    reject(err);
                }
            });
        }).on('error', (err) => {
            // Fallback to local file on error
            if (fs.existsSync(NIFTY100_FILE)) {
                try {
                    const localContent = fs.readFileSync(NIFTY100_FILE, 'utf-8');
                    const symbols = parseCsvSymbols(localContent);
                    if (symbols.length > 0) {
                        console.log(`Network error, fallback to local Nifty 100 CSV.`);
                        return resolve(symbols);
                    }
                } catch (readErr) {
                    // Ignore and reject original error
                }
            }
            reject(err);
        });
    });
}

module.exports = { getNifty100Symbols };
