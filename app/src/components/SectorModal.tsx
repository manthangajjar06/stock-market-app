import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { MarketData } from '../types';

interface SectorModalProps {
    marketName: string | null;
    marketData: MarketData | null;
    onClose: () => void;
}

export default function SectorModal({ marketName, marketData, onClose }: SectorModalProps) {
    const insets = useSafeAreaInsets();
    const { colors } = useTheme();

    if (!marketName) return null;

    const sectors = marketData?.sectors || [];
    const isLoading = marketData?.loading;
    const isError = marketData?.error;

    return (
        <Modal
            visible={!!marketName}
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
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{marketName} Sectors</Text>
                        <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.btnBg }]}>
                            <Ionicons name="close" size={20} color={colors.textPrimary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView 
                        style={styles.modalBody} 
                        contentContainerStyle={styles.scrollContentContainer}
                        showsVerticalScrollIndicator={false}
                    >
                        {isLoading ? <Text style={[styles.statusText, { color: colors.textSecondary }]}>Loading sectors...</Text> : null}
                        {isError ? <Text style={[styles.statusText, { color: colors.red }]}>Failed to load sector data</Text> : null}
                        {!isLoading && !isError && sectors.length === 0 ? (
                            <Text style={[styles.statusText, { color: colors.textSecondary }]}>No sector data available.</Text>
                        ) : null}
                        {!isLoading && !isError && sectors.map((sector, idx) => {
                            const val = sector.change;
                            const rounded = (Math.round(val * 100) / 100).toFixed(2);
                            const displayStr = (val > 0 ? '+' : '') + rounded + '%';
                            const color = val > 0 ? colors.green : val < 0 ? colors.red : colors.textPrimary;

                            return (
                                <View style={[styles.sectorRow, { borderBottomColor: colors.cardBorder }]} key={idx}>
                                    <Text style={[styles.sectorName, { color: colors.textPrimary }]}>{sector.name}</Text>
                                    <Text style={[styles.sectorVal, { color }]}>{displayStr}</Text>
                                </View>
                            );
                        })}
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
        maxHeight: '75%',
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
        fontSize: 18,
        fontWeight: '900',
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
    statusText: {
        fontSize: 13,
        textAlign: 'center',
        paddingVertical: 20,
    },
    sectorRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    sectorName: {
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
        marginRight: 10,
    },
    sectorVal: {
        fontSize: 13,
        fontWeight: '800',
    }
});
