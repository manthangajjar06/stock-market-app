import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, Text } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import EventSource from 'react-native-sse';
import Header from './src/components/Header';
import ScrapeForm from './src/components/ScrapeForm';
import ProgressBar from './src/components/ProgressBar';
import ResultsGrid from './src/components/ResultsGrid';
import FailedSection from './src/components/FailedSection';
import StockDetailModal from './src/components/StockDetailModal';
import SectorModal from './src/components/SectorModal';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { getApiUrl, initApiUrl } from './src/config';
import { getOrInitSessionId } from './src/services/session';
import { apiGet, apiPost, getHeaders } from './src/services/api';
import { Stock, MarketData, ScrapeJobParams, ProgressState } from './src/types';

type SSECustomEvents = 'progress' | 'scrape_error' | 'result' | 'complete' | 'error' | 'open' | 'message';

function MainAppContent() {
    const insets = useSafeAreaInsets();
    const { colors, theme } = useTheme();

    const [isReady, setIsReady] = useState<boolean>(false);
    const [allResults, setAllResults] = useState<Stock[]>([]);
    const [failedStocks, setFailedStocks] = useState<string[]>([]);
    const [usMarket, setUsMarket] = useState<MarketData>({ loading: true });
    const [sgMarket, setSgMarket] = useState<MarketData>({ loading: true });

    const [lastFilters, setLastFilters] = useState<string[]>([
        'Government of Singapore', 'Europacific Growth Fund', 'Goldman Sachs'
    ]);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [progressState, setProgressState] = useState<ProgressState>({
        active: false,
        progress: 0,
        text: 'Starting engine...',
        isComplete: false
    });

    const [errorMsg, setErrorMsg] = useState<string>('');
    const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
    const [sectorModalState, setSectorModalState] = useState<{ name: string; data: MarketData } | null>(null);

    const eventSourceRef = useRef<EventSource<SSECustomEvents> | null>(null);
    const errorGraceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearErrorGrace = () => {
        if (errorGraceTimerRef.current) {
            clearTimeout(errorGraceTimerRef.current);
            errorGraceTimerRef.current = null;
        }
    };

    const loadInitialData = async () => {
        try {
            const resResults = await apiGet('/api/results').catch(() => ({ data: [] }));
            if (Array.isArray(resResults.data) && resResults.data.length > 0) {
                setAllResults(resResults.data);
            }

            const resUS = await apiGet('/api/us-market').catch(() => ({ data: { error: true } }));
            setUsMarket({ loading: false, ...resUS.data });

            const resSG = await apiGet('/api/sg-market').catch(() => ({ data: { error: true } }));
            setSgMarket({ loading: false, ...resSG.data });

        } catch (err) {
            console.error('API load error:', err);
        }
    };

    // Strict startup sequencing: Load saved config & sessionId FIRST before any API call
    useEffect(() => {
        let isMounted = true;
        const initializeApp = async () => {
            try {
                await initApiUrl();
                console.log('[DEBUG] Resolved API URL:', getApiUrl(''));
                await getOrInitSessionId();
                if (isMounted) {
                    setIsReady(true);
                    await loadInitialData();
                }
            } catch (err) {
                console.error('App initialization error:', err);
                if (isMounted) setIsReady(true);
            }
        };

        initializeApp();

        return () => {
            isMounted = false;
            clearErrorGrace();
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }
        };
    }, []);

    const handleStartJob = async ({ filters, file, symbols, useNifty100 }: ScrapeJobParams) => {
        setLastFilters(filters);
        clearErrorGrace();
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

        try {
            const formData = new FormData();
            formData.append('filters', JSON.stringify(filters));
            formData.append('useNifty100', String(useNifty100));

            if (!useNifty100) {
                if (file) {
                    formData.append('file', {
                        uri: file.uri,
                        name: file.name || 'stocks.xlsx',
                        type: file.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    } as any);
                } else if (symbols) {
                    formData.append('symbols', symbols);
                }
            }

            const response = await apiPost('/api/scrape', formData, true);
            const responseText = await response.text();
            let data: any = {};
            try {
                data = JSON.parse(responseText);
            } catch (jsonErr) {
                if (!response.ok) {
                    throw new Error(`Server returned HTTP ${response.status}: ${response.statusText || 'Unavailable'}`);
                }
                throw new Error('Invalid JSON response from server');
            }

            if (!response.ok) throw new Error(data.error || 'Failed to initiate job');

            // Establish exact 1-to-1 EventSource connection with X-Session-Id header and query param fallback
            const streamUrl = getApiUrl(`/api/stream/${data.jobId}?sessionId=${data.sessionId || ''}`);
            const eventSource = new EventSource<SSECustomEvents>(streamUrl, {
                headers: getHeaders(),
                pollingInterval: 3000
            });
            eventSourceRef.current = eventSource;

            ['open', 'progress', 'result'].forEach(type => {
                eventSource.addEventListener(type as any, () => {
                    if (eventSourceRef.current === eventSource) {
                        clearErrorGrace();
                    }
                });
            });

            eventSource.addEventListener('progress', (e: any) => {
                if (eventSourceRef.current !== eventSource) return;
                clearErrorGrace();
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

            eventSource.addEventListener('scrape_error', (e: any) => {
                if (eventSourceRef.current !== eventSource) return;
                clearErrorGrace();
                if (!e.data) return;
                try {
                    const errData = JSON.parse(e.data);
                    setFailedStocks(prev => [...new Set([...prev, errData.symbol])]);
                } catch (err) {
                    console.error('Error parsing scrape_error SSE:', err);
                }
            });

            eventSource.addEventListener('result', (e: any) => {
                if (eventSourceRef.current !== eventSource) return;
                clearErrorGrace();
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

            eventSource.addEventListener('complete', (e: any) => {
                if (eventSourceRef.current !== eventSource) return;
                clearErrorGrace();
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

            eventSource.addEventListener('error', (e: any) => {
                if (eventSourceRef.current !== eventSource) return;
                if (errorGraceTimerRef.current) return;

                errorGraceTimerRef.current = setTimeout(() => {
                    if (eventSourceRef.current === eventSource) {
                        eventSource.close();
                        eventSourceRef.current = null;
                        setIsSubmitting(false);
                        setProgressState(prev => ({ ...prev, active: false }));
                        if (e.data) {
                            try {
                                setErrorMsg(JSON.parse(e.data).message);
                            } catch (err) {
                                setErrorMsg('Stream connection error');
                            }
                        } else {
                            setErrorMsg('Stream connection closed unexpectedly');
                        }
                    }
                    errorGraceTimerRef.current = null;
                }, 9000);
            });

        } catch (err: any) {
            setIsSubmitting(false);
            setProgressState(prev => ({ ...prev, active: false }));
            setErrorMsg(err.message || 'Error starting scrape job');
        }
    };

    const handleClearDashboard = async () => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        clearErrorGrace();
        setIsSubmitting(false);
        setProgressState(prev => ({ ...prev, active: false }));
        setAllResults([]);
        setFailedStocks([]);
        setErrorMsg('');
        try {
            await apiPost('/api/clear-cache').catch(() => {});
        } catch (err) {
            console.error('Failed to clear cache:', err);
        }
    };

    const handleRetryFailed = () => {
        if (failedStocks.length === 0) return;
        handleStartJob({
            filters: lastFilters,
            symbols: failedStocks.join(', '),
            useNifty100: false,
            file: null
        });
    };

    const handleOpenSectorModal = (name: string, marketData: MarketData) => {
        setSectorModalState({ name, data: marketData });
    };

    if (!isReady) {
        return null;
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
            <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />
            
            <Header 
                usMarket={usMarket}
                sgMarket={sgMarket}
                onOpenSectorModal={handleOpenSectorModal}
            />

            <ScrollView 
                style={styles.scrollContent} 
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 16 }}
                showsVerticalScrollIndicator={false}
            >
                <ScrapeForm 
                    onSubmitJob={handleStartJob}
                    isSubmitting={isSubmitting}
                />

                {progressState.active ? (
                    <ProgressBar 
                        progress={progressState.progress}
                        progressText={progressState.text}
                        isComplete={progressState.isComplete}
                    />
                ) : null}

                {errorMsg ? (
                    <View style={[styles.errorBox, { backgroundColor: colors.cardBg, borderColor: colors.red }]}>
                        <Text style={[styles.errorText, { color: colors.red }]}>
                            {errorMsg.toUpperCase()}
                        </Text>
                    </View>
                ) : null}

                <ResultsGrid 
                    results={allResults}
                    onClear={handleClearDashboard}
                    onSelectStock={(stock) => setSelectedStock(stock)}
                />

                <FailedSection 
                    failedStocks={failedStocks}
                    onRetry={handleRetryFailed}
                />
            </ScrollView>

            {selectedStock ? (
                <StockDetailModal 
                    stock={selectedStock}
                    onClose={() => setSelectedStock(null)}
                />
            ) : null}

            {sectorModalState ? (
                <SectorModal 
                    marketName={sectorModalState.name}
                    marketData={sectorModalState.data}
                    onClose={() => setSectorModalState(null)}
                />
            ) : null}
        </View>
    );
}

export default function App() {
    return (
        <SafeAreaProvider>
            <ThemeProvider>
                <MainAppContent />
            </ThemeProvider>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flex: 1,
    },
    errorBox: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        marginHorizontal: 16,
        marginTop: 12,
    },
    errorText: {
        fontSize: 12,
        fontWeight: 'bold',
        textAlign: 'center',
    }
});
