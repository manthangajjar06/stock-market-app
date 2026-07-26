import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Stock } from '../types';

interface StockCardProps {
    stock: Stock;
    onClick: (stock: Stock) => void;
}

export default function StockCard({ stock, onClick }: StockCardProps) {
    const { colors } = useTheme();

    const [screenerErr, setScreenerErr] = React.useState(false);
    const [tvErr, setTvErr] = React.useState(false);

    const fiiVal = parseFloat(stock.fiiPercent || '0') || 0;
    const diiVal = parseFloat(stock.diiPercent || '0') || 0;
    const totalVal = (fiiVal + diiVal).toFixed(2) + '%';

    const screenerUrl = `https://www.screener.in/company/${stock.symbol}/`;
    const tvUrl = `https://www.tradingview.com/chart/?symbol=NSE:${encodeURIComponent(stock.symbol)}`;

    const openLink = (url: string) => {
        Linking.openURL(url).catch(err => console.error('Failed to open link:', err));
    };

    return (
        <TouchableOpacity 
            style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            onPress={() => onClick(stock)}
            activeOpacity={0.85}
        >
            <View style={styles.cardHeader}>
                <Text style={[styles.symbolText, { color: colors.textPrimary }]}>{stock.symbol}</Text>
                <View style={[styles.badge, { backgroundColor: colors.btnBg }]}>
                    <Text style={[styles.badgeText, { color: colors.accentColor }]}>₹ {stock.marketCap || 'N/A'}</Text>
                </View>
            </View>

            <View style={styles.dataRows}>
                <View style={styles.row}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>FII %</Text>
                    <Text style={[styles.value, { color: colors.textPrimary }]}>{stock.fiiPercent || 'N/A'}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>DII %</Text>
                    <Text style={[styles.value, { color: colors.textPrimary }]}>{stock.diiPercent || 'N/A'}</Text>
                </View>

                <View style={[styles.row, styles.totalRow, { borderTopColor: colors.cardBorder }]}>
                    <Text style={[styles.labelBold, { color: colors.textPrimary }]}>Total (F+D)</Text>
                    <Text style={[styles.valueGreen, { color: colors.green }]}>{totalVal}</Text>
                </View>
            </View>

            {stock.fiiInvestorsFound ? (
                <View style={styles.investorContainer}>
                    <Text style={[styles.investorLabel, { color: colors.textSecondary }]}>MATCHED FIIs:</Text>
                    <Text style={[styles.investorText, { color: colors.textPrimary }]} numberOfLines={2}>
                        {stock.fiiInvestorsFound}
                    </Text>
                </View>
            ) : null}

            <View style={[styles.actionsRow, { borderTopColor: colors.cardBorder }]}>
                <TouchableOpacity 
                    style={[styles.actionBtn, { backgroundColor: colors.btnBg }]}
                    onPress={() => openLink(screenerUrl)}
                >
                    {!screenerErr ? (
                        <Image 
                            source={{ uri: 'https://cdn-static.screener.in/favicon/favicon-32x32.00205914303a.png' }}
                            style={styles.btnFavicon} 
                            resizeMode="contain"
                            onError={() => setScreenerErr(true)}
                        />
                    ) : (
                        <Ionicons name="globe-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    )}
                    <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>Screener</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionBtn, { backgroundColor: colors.btnBg }]}
                    onPress={() => openLink(tvUrl)}
                >
                    {!tvErr ? (
                        <Image 
                            source={{ uri: 'https://static.tradingview.com/static/images/favicon.ico' }}
                            style={styles.btnFavicon} 
                            resizeMode="contain"
                            onError={() => setTvErr(true)}
                        />
                    ) : (
                        <Ionicons name="stats-chart-outline" size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
                    )}
                    <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>TradingView</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 14,
        marginBottom: 12,
        marginHorizontal: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    symbolText: {
        fontSize: 18,
        fontWeight: '900',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '800',
    },
    dataRows: {
        gap: 4,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 2,
    },
    totalRow: {
        borderTopWidth: 1,
        marginTop: 4,
        paddingTop: 6,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
    },
    labelBold: {
        fontSize: 12,
        fontWeight: '800',
    },
    value: {
        fontSize: 12,
        fontWeight: '700',
    },
    valueGreen: {
        fontSize: 13,
        fontWeight: '900',
    },
    investorContainer: {
        marginTop: 8,
        paddingTop: 6,
    },
    investorLabel: {
        fontSize: 10,
        fontWeight: '800',
        marginBottom: 2,
    },
    investorText: {
        fontSize: 11,
        fontWeight: '600',
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 10,
        borderTopWidth: 1,
        marginTop: 10,
        paddingTop: 10,
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderRadius: 6,
    },
    btnFavicon: {
        width: 16,
        height: 16,
        marginRight: 6,
        borderRadius: 3,
    },
    actionBtnText: {
        fontSize: 11,
        fontWeight: '700',
    }
});
