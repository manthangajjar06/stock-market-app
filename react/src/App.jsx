import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import ScrapeForm from './components/ScrapeForm';
import ProgressBar from './components/ProgressBar';
import ResultsGrid from './components/ResultsGrid';
import FailedSection from './components/FailedSection';
import StockDetailModal from './components/StockDetailModal';
import SectorModal from './components/SectorModal';
import { ThemeProvider } from './context/ThemeContext';
import { getApiUrl } from './config';
import { getSessionId, getApiHeaders } from './services/session';

export default function App() {
    const [allResults, setAllResults] = useState([]);
    const [failedStocks, setFailedStocks] = useState([]);
    const [usMarket, setUsMarket] = useState({ loading: true });
    const [sgMarket, setSgMarket] = useState({ loading: true });

    const [lastFilters, setLastFilters] = useState([
        'Government of Singapore', 'Europacific Growth Fund', 'Goldman Sachs'
    ]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [progressState, setProgressState] = useState({
        active: false,
        progress: 0,
        text: 'Starting engine...',
        isComplete: false
    });

    const [errorMsg, setErrorMsg] = useState('');
    const [selectedStock, setSelectedStock] = useState(null);
    const [sectorModalState, setSectorModalState] = useState(null);

    const eventSourceRef = useRef(null);

    // Initial data fetch on load
    useEffect(() => {
        const headers = getApiHeaders();

        // Load initial persistent results
        fetch(getApiUrl('/api/results'), { 
            headers,
            credentials: 'include' 
        })
            .then(res => res.ok ? res.json() : [])
            .then(data => {
                if (Array.isArray(data) && data.length > 0) {
                    setAllResults(data);
                }
            })
            .catch(err => console.error('Failed to fetch results:', err));

        // Load US market data
        fetch(getApiUrl('/api/us-market'), { 
            headers,
            credentials: 'include' 
        })
            .then(res => res.ok ? res.json() : { error: true })
            .then(data => setUsMarket({ loading: false, ...data }))
            .catch(err => setUsMarket({ loading: false, error: true }));

        // Load SG market data
        fetch(getApiUrl('/api/sg-market'), { 
            headers,
            credentials: 'include' 
        })
            .then(res => res.ok ? res.json() : { error: true })
            .then(data => setSgMarket({ loading: false, ...data }))
            .catch(err => setSgMarket({ loading: false, error: true }));

        return () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }
        };
    }, []);

    const handleStartJob = async ({ filters, file, symbols, useNifty100 }) => {
        setLastFilters(filters);
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
        }

        if (!useNifty100 && !file && (!symbols || !symbols.trim())) {
            setErrorMsg('Please upload an Excel file, paste stock symbols, or select Nifty 100.');
            return;
        }

        setErrorMsg('');
        setFailedStocks([]);
        setIsSubmitting(true);
        setProgressState({
            active: true,
            progress: 0,
            text: 'INITIALIZING BATCH...',
            isComplete: false
        });

        const formData = new FormData();
        formData.append('filters', JSON.stringify(filters));
        formData.append('useNifty100', useNifty100);

        if (!useNifty100) {
            if (file) {
                formData.append('file', file);
            } else if (symbols) {
                formData.append('symbols', symbols);
            }
        }

        try {
            const sessionId = getSessionId();

            const response = await fetch(getApiUrl('/api/scrape'), {
                method: 'POST',
                body: formData,
                headers: {
                    'x-session-id': sessionId
                },
                credentials: 'include'
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to initiate job');

            // Explicitly attach sessionId query param and enable withCredentials
            // This guarantees cross-origin streaming works on Vercel -> Render even if 3rd-party cookies are blocked
            const streamUrl = getApiUrl(`/api/stream/${data.jobId}?sessionId=${encodeURIComponent(sessionId)}`);
            const eventSource = new EventSource(streamUrl, { withCredentials: true });
            eventSourceRef.current = eventSource;

            let errorGraceTimer = null;

            eventSource.addEventListener('open', () => {
                if (errorGraceTimer) {
                    clearTimeout(errorGraceTimer);
                    errorGraceTimer = null;
                }
            });

            eventSource.addEventListener('progress', (e) => {
                if (errorGraceTimer) {
                    clearTimeout(errorGraceTimer);
                    errorGraceTimer = null;
                }
                if (!e.data) return;
                try {
                    const res = JSON.parse(e.data);
                    const percent = res.total > 0 ? Math.round((res.processed / res.total) * 100) : 0;
                    setProgressState(prev => ({
                        ...prev,
                        progress: percent,
                        text: `PROCESSED ${res.processed} / ${res.total}: ${res.symbol} (${res.statusMsg || 'OK'})`
                    }));
                } catch (err) {
                    console.error('Error parsing progress SSE:', err);
                }
            });

            eventSource.addEventListener('scrape_error', (e) => {
                if (errorGraceTimer) {
                    clearTimeout(errorGraceTimer);
                    errorGraceTimer = null;
                }
                if (!e.data) return;
                try {
                    const errData = JSON.parse(e.data);
                    setFailedStocks(prev => [...new Set([...prev, errData.symbol])]);
                } catch (err) {
                    console.error('Error parsing scrape_error SSE:', err);
                }
            });

            eventSource.addEventListener('result', (e) => {
                if (errorGraceTimer) {
                    clearTimeout(errorGraceTimer);
                    errorGraceTimer = null;
                }
                if (!e.data) return;
                try {
                    const stock = JSON.parse(e.data);
                    setAllResults(prev => {
                        if (prev.some(item => item.symbol === stock.symbol)) return prev;
                        return [...prev, stock];
                    });
                } catch (err) {
                    console.error('Error parsing result SSE:', err);
                }
            });

            eventSource.addEventListener('complete', (e) => {
                if (errorGraceTimer) {
                    clearTimeout(errorGraceTimer);
                    errorGraceTimer = null;
                }
                eventSource.close();
                setIsSubmitting(false);

                let timeStr = '';
                if (e.data) {
                    try {
                        const parsed = JSON.parse(e.data);
                        if (parsed.totalTime) {
                            const elapsed = parsed.totalTime;
                            const minutes = Math.floor(elapsed / 60000);
                            const seconds = ((elapsed % 60000) / 1000).toFixed(1);
                            timeStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
                        }
                    } catch (err) {
                        console.error('Error parsing completion data:', err);
                    }
                }

                setProgressState({
                    active: true,
                    progress: 100,
                    text: `BATCH COMPLETED SUCCESSFULLY ${timeStr ? `IN ${timeStr}` : ''}`.toUpperCase(),
                    isComplete: true
                });

                setTimeout(() => {
                    setProgressState(prev => ({ ...prev, active: false }));
                }, 3000);
            });

            eventSource.addEventListener('error', (e) => {
                // If the browser is still attempting to reconnect (readyState === 0 / CONNECTING),
                // do not terminate immediately. Wait for genuine closure or timeout.
                if (eventSource.readyState === EventSource.CONNECTING) {
                    console.warn('SSE reconnecting...');
                    return;
                }

                if (errorGraceTimer) return;

                errorGraceTimer = setTimeout(() => {
                    // Double check if connection re-established during grace period
                    if (eventSource.readyState === EventSource.OPEN) {
                        errorGraceTimer = null;
                        return;
                    }

                    eventSource.close();
                    setIsSubmitting(false);
                    setProgressState(prev => ({ ...prev, active: false }));
                    if (e && e.data) {
                        try {
                            setErrorMsg(JSON.parse(e.data).message);
                        } catch (err) {
                            setErrorMsg('Stream connection error');
                        }
                    } else {
                        setErrorMsg('Stream connection closed unexpectedly');
                    }
                    errorGraceTimer = null;
                }, 5000);
            });

        } catch (err) {
            setIsSubmitting(false);
            setProgressState(prev => ({ ...prev, active: false }));
            setErrorMsg(err.message || 'Error starting scrape job');
        }
    };

    const handleClearDashboard = async () => {
        setAllResults([]);
        setFailedStocks([]);
        setErrorMsg('');
        try {
            await fetch(getApiUrl('/api/clear-cache'), { 
                method: 'POST', 
                headers: getApiHeaders(),
                credentials: 'include' 
            });
        } catch (err) {
            console.error('Failed to clear cache:', err);
        }
    };

    const handleRetryFailed = () => {
        if (failedStocks.length === 0) return;
        handleStartJob({
            filters: lastFilters,
            symbols: failedStocks.join(', '),
            useNifty100: false
        });
    };

    const handleOpenSectorModal = (name, marketData) => {
        setSectorModalState({ name, data: marketData });
    };

    return (
        <ThemeProvider>
            <div>
                <Header
                    usMarket={usMarket}
                    sgMarket={sgMarket}
                    onOpenSectorModal={handleOpenSectorModal}
                />

                <div className="container">
                    <main>
                        <ScrapeForm
                            onSubmitJob={handleStartJob}
                            isSubmitting={isSubmitting}
                        />

                        {progressState.active && (
                            <ProgressBar
                                progress={progressState.progress}
                                progressText={progressState.text}
                                isComplete={progressState.isComplete}
                            />
                        )}

                        {errorMsg && (
                            <div className="error-msg">
                                {errorMsg.toUpperCase()}
                            </div>
                        )}

                        <ResultsGrid
                            results={allResults}
                            onClear={handleClearDashboard}
                            onSelectStock={(stock) => setSelectedStock(stock)}
                        />

                        <FailedSection
                            failedStocks={failedStocks}
                            onRetry={handleRetryFailed}
                        />
                    </main>
                </div>

                {selectedStock && (
                    <StockDetailModal
                        stock={selectedStock}
                        onClose={() => setSelectedStock(null)}
                    />
                )}

                {sectorModalState && (
                    <SectorModal
                        marketName={sectorModalState.name}
                        marketData={sectorModalState.data}
                        onClose={() => setSectorModalState(null)}
                    />
                )}
            </div>
        </ThemeProvider>
    );
}
