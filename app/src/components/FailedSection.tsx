import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface FailedSectionProps {
    failedStocks: string[];
    onRetry: () => void;
}

export default function FailedSection({ failedStocks, onRetry }: FailedSectionProps) {
    const { colors } = useTheme();

    if (!failedStocks || failedStocks.length === 0) return null;

    return (
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.red }]}>
            <View style={styles.headerRow}>
                <View style={styles.titleGroup}>
                    <Ionicons name="warning-outline" size={18} color={colors.red} style={{ marginRight: 6 }} />
                    <Text style={[styles.title, { color: colors.red }]}>
                        FAILED STOCKS ({failedStocks.length})
                    </Text>
                </View>

                <TouchableOpacity 
                    style={[styles.retryBtn, { backgroundColor: colors.red }]}
                    onPress={onRetry}
                    activeOpacity={0.8}
                >
                    <Ionicons name="refresh-outline" size={14} color="#FFF" style={{ marginRight: 4 }} />
                    <Text style={styles.retryBtnText}>RETRY ALL</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.symbolBadgeContainer}>
                {failedStocks.map(sym => (
                    <View key={sym} style={[styles.badge, { backgroundColor: colors.inputBg, borderColor: colors.cardBorder }]}>
                        <Text style={[styles.badgeText, { color: colors.textPrimary }]}>{sym}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 14,
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 24,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    titleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    title: {
        fontSize: 12,
        fontWeight: '900',
    },
    retryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    },
    retryBtnText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '900',
    },
    symbolBadgeContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    badge: {
        borderWidth: 1,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '700',
    }
});
