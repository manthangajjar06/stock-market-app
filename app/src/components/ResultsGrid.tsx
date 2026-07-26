import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import StockCard from './StockCard';
import { useTheme } from '../context/ThemeContext';
import { Stock } from '../types';

interface ResultsGridProps {
    results: Stock[];
    onClear: () => void;
    onSelectStock: (stock: Stock) => void;
}

type SortOption = 'none' | 'mcapDesc' | 'fiiDesc';

export default function ResultsGrid({ results, onClear, onSelectStock }: ResultsGridProps) {
    const { colors } = useTheme();
    const [sortOption, setSortOption] = useState<SortOption>('none');

    const csvEscape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const handleExport = async () => {
        if (!results || results.length === 0) return;
        try {
            const headers = ['Symbol', 'Market Cap (Cr)', 'FII %', 'DII %', 'Matched FIIs'];
            const rows = results.map(stock => [
                csvEscape(stock.symbol),
                csvEscape(stock.marketCap),
                csvEscape(stock.fiiPercent),
                csvEscape(stock.diiPercent),
                csvEscape(stock.fiiInvestorsFound)
            ]);

            const csvContent = [headers.map(csvEscape).join(','), ...rows.map(e => e.join(','))].join('\n');
            const fileUri = `${FileSystem.documentDirectory}fii_matched_stocks_${new Date().toISOString().slice(0, 10)}.csv`;

            await FileSystem.writeAsStringAsync(fileUri, csvContent, {
                encoding: FileSystem.EncodingType.UTF8
            });

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'text/csv',
                    dialogTitle: 'Export FII Matched Stocks'
                });
            } else {
                Alert.alert('Export Successful', `Saved file to: ${fileUri}`);
            }
        } catch (err) {
            console.error('Failed to export CSV:', err);
            Alert.alert('Export Error', 'Could not generate CSV file');
        }
    };

    let sortedResults = [...results];
    if (sortOption === 'mcapDesc') {
        sortedResults.sort((a, b) => (b.marketCapRaw || 0) - (a.marketCapRaw || 0));
    } else if (sortOption === 'fiiDesc') {
        sortedResults.sort((a, b) => (b.fiiPercentRaw || 0) - (a.fiiPercentRaw || 0));
    }

    if (!results || results.length === 0) return null;

    return (
        <View style={styles.container}>
            <View style={styles.resultsHeader}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                    TOP MATCHES ({results.length})
                </Text>
                
                <View style={styles.actionsRow}>
                    <TouchableOpacity 
                        style={[
                            styles.sortToggleBtn, 
                            { backgroundColor: colors.btnBg }
                        ]}
                        onPress={() => {
                            if (sortOption === 'none') setSortOption('mcapDesc');
                            else if (sortOption === 'mcapDesc') setSortOption('fiiDesc');
                            else setSortOption('none');
                        }}
                    >
                        <Ionicons name="swap-vertical-outline" size={14} color={colors.textPrimary} style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>
                            {sortOption === 'mcapDesc' ? 'Sort: Mcap' : sortOption === 'fiiDesc' ? 'Sort: FII %' : 'Sort: Default'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.exportBtn, { backgroundColor: colors.accentColor }]}
                        onPress={handleExport}
                    >
                        <Ionicons name="download-outline" size={14} color="#FFF" style={{ marginRight: 4 }} />
                        <Text style={styles.exportBtnText}>CSV</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.clearBtn, { backgroundColor: colors.red }]}
                        onPress={onClear}
                    >
                        <Ionicons name="trash-outline" size={14} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </View>

            {sortedResults.map((stock) => (
                <StockCard 
                    key={stock.symbol} 
                    stock={stock} 
                    onClick={onSelectStock}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
    },
    resultsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: 16,
        marginBottom: 12,
    },
    title: {
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center',
    },
    sortToggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 6,
    },
    actionBtnText: {
        fontSize: 11,
        fontWeight: '700',
    },
    exportBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    },
    exportBtnText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '800',
    },
    clearBtn: {
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    }
});
