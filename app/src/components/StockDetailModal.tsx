import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Stock } from '../types';

interface StockDetailModalProps {
    stock: Stock | null;
    onClose: () => void;
}

export default function StockDetailModal({ stock, onClose }: StockDetailModalProps) {
    const insets = useSafeAreaInsets();
    const { colors } = useTheme();

    if (!stock) return null;

    const fii = parseFloat(stock.fiiPercent || '0') || 0;
    const dii = parseFloat(stock.diiPercent || '0') || 0;
    const govt = parseFloat(stock.govtPercent || '0') || 0;
    const publicVal = parseFloat(stock.publicPercent || '0') || 0;
    const promoter = parseFloat(stock.promoterPercent || '0') || 0;

    const totalFD = (fii + dii).toFixed(2) + '%';
    const totalInst = (fii + dii + govt).toFixed(2) + '%';

    const renderShareholdingBar = (label: string, value: string | undefined, barColor: string, isBold = false) => {
        const valNum = parseFloat(value || '0') || 0;
        const widthPercent = Math.min(100, Math.max(0, valNum));

        return (
            <View style={styles.barItem} key={label}>
                <View style={styles.barHeaderRow}>
                    <Text style={[styles.barLabel, { color: colors.textPrimary, fontWeight: isBold ? '900' : '700' }]}>{label}</Text>
                    <Text style={[styles.barValue, { color: isBold ? colors.green : colors.textPrimary, fontWeight: isBold ? '900' : '800' }]}>{value || 'N/A'}</Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: colors.btnBg }]}>
                    <View style={[styles.barFill, { width: `${widthPercent}%`, backgroundColor: barColor }]} />
                </View>
            </View>
        );
    };

    return (
        <Modal
            visible={!!stock}
            animationType="slide"
            transparent={true}
            statusBarTranslucent={true}
            onRequestClose={onClose}
        >
            <TouchableOpacity 
                style={styles.overlay} 
                activeOpacity={1} 
                onPress={onClose}
            >
                <View 
                    style={[
                        styles.modalCard, 
                        { 
                            backgroundColor: colors.cardBg, 
                            borderColor: colors.cardBorder,
                            paddingBottom: Math.max(insets.bottom, 16) + 16
                        }
                    ]}
                    onStartShouldSetResponder={() => true}
                >
                    <View style={[styles.modalHeader, { borderBottomColor: colors.cardBorder }]}>
                        <View>
                            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{stock.symbol}</Text>
                            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>Detailed Shareholding Structure</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.btnBg }]}>
                            <Ionicons name="close" size={20} color={colors.textPrimary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView 
                        style={styles.modalBody} 
                        contentContainerStyle={styles.scrollContentContainer}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Summary Metrics Box */}
                        <View style={[styles.statBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                            <View style={styles.statRow}>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>MARKET CAP</Text>
                                <Text style={[styles.statVal, { color: colors.textPrimary }]}>₹ {stock.marketCap || 'N/A'}</Text>
                            </View>
                            <View style={styles.statRow}>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>TOTAL INSTITUTIONAL (F+D)</Text>
                                <Text style={[styles.statValGreen, { color: colors.green }]}>{totalFD}</Text>
                            </View>
                            {govt > 0 ? (
                                <View style={styles.statRow}>
                                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>TOTAL (F+D+GOVT)</Text>
                                    <Text style={[styles.statValGreen, { color: colors.green }]}>{totalInst}</Text>
                                </View>
                            ) : null}
                        </View>

                        {/* Breakdown Bars */}
                        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>HOLDING PATTERN BREAKDOWN</Text>

                        {renderShareholdingBar('FII Holding', stock.fiiPercent, colors.accentColor)}
                        {renderShareholdingBar('DII Holding', stock.diiPercent, '#A1A1AA')}
                        {promoter > 0 ? renderShareholdingBar('Promoters', stock.promoterPercent, '#8B5CF6') : null}
                        {govt > 0 ? renderShareholdingBar('Government', stock.govtPercent, '#3B82F6') : null}
                        {publicVal > 0 ? renderShareholdingBar('Public / Others', stock.publicPercent, colors.textSecondary) : null}

                        {/* Matched FII List */}
                        {stock.fiiInvestorsFound ? (
                            <View style={[styles.matchedBox, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                                <Text style={[styles.matchedTitle, { color: colors.textSecondary }]}>MATCHED FII INVESTORS</Text>
                                <Text style={[styles.matchedText, { color: colors.textPrimary }]}>
                                    {stock.fiiInvestorsFound}
                                </Text>
                            </View>
                        ) : null}

                        {/* Visual Total F+D Bar */}
                        <View style={styles.totalBarSection}>
                            {renderShareholdingBar('Total (F+D)', totalFD, colors.green, true)}
                        </View>
                    </ScrollView>
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
        margin: 0,
        padding: 0,
    },
    modalCard: {
        width: '100%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        borderWidth: 1,
        borderBottomWidth: 0,
        maxHeight: '85%',
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 40,
        marginBottom: 0,
        marginHorizontal: 0,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        paddingBottom: 12,
        marginBottom: 12,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '900',
    },
    modalSubtitle: {
        fontSize: 11,
        fontWeight: '600',
        marginTop: 2,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalBody: {
        flexGrow: 1,
    },
    scrollContentContainer: {
        paddingBottom: 20,
    },
    statBox: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 12,
        marginBottom: 16,
        gap: 8,
    },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 11,
        fontWeight: '800',
    },
    statVal: {
        fontSize: 13,
        fontWeight: '800',
    },
    statValGreen: {
        fontSize: 14,
        fontWeight: '900',
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '900',
        marginBottom: 12,
        letterSpacing: 0.5,
    },
    barItem: {
        marginBottom: 12,
    },
    barHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    barLabel: {
        fontSize: 12,
    },
    barValue: {
        fontSize: 12,
    },
    barTrack: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    barFill: {
        height: '100%',
        borderRadius: 4,
    },
    matchedBox: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 12,
        marginTop: 10,
        marginBottom: 10,
    },
    matchedTitle: {
        fontSize: 10,
        fontWeight: '900',
        marginBottom: 4,
    },
    matchedText: {
        fontSize: 12,
        fontWeight: '600',
        lineHeight: 18,
    },
    totalBarSection: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#27272A',
    }
});
