import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { MarketData } from '../types';

interface HeaderProps {
    usMarket: MarketData;
    sgMarket: MarketData;
    onOpenSectorModal: (name: string, marketData: MarketData) => void;
    currentServerUrl: string;
    onUpdateServerUrl: (newUrl: string) => void;
}

export default function Header({ 
    usMarket, 
    sgMarket, 
    onOpenSectorModal, 
    currentServerUrl, 
    onUpdateServerUrl 
}: HeaderProps) {
    const insets = useSafeAreaInsets();
    const { theme, toggleTheme, colors } = useTheme();
    const [ipModalVisible, setIpModalVisible] = useState(false);
    const [tempUrl, setTempUrl] = useState(currentServerUrl || '');

    const renderMarketValue = (marketData: MarketData) => {
        if (!marketData || marketData.loading) {
            return <Text style={[styles.marketValueText, { color: colors.textSecondary }]}>Loading...</Text>;
        }
        if (marketData.error || marketData.marketChange === undefined) {
            return <Text style={[styles.marketValueText, { color: colors.textSecondary }]}>N/A</Text>;
        }
        const val = marketData.marketChange;
        const rounded = (Math.round(val * 100) / 100).toFixed(2);
        const displayStr = (val > 0 ? '+' : '') + rounded + '%';
        const color = val > 0 ? colors.green : val < 0 ? colors.red : colors.textPrimary;
        return <Text style={[styles.marketValueText, { color }]}>{displayStr}</Text>;
    };

    const handleSaveUrl = () => {
        onUpdateServerUrl(tempUrl);
        setIpModalVisible(false);
    };

    return (
        <View style={[styles.headerContainer, { backgroundColor: colors.bgSecondary, borderBottomColor: colors.cardBorder, paddingTop: Math.max(insets.top, 16) }]}>
            <View style={styles.topRow}>
                <View style={styles.brandGroup}>
                    <View style={[styles.logoIcon, { backgroundColor: colors.accentColor }]} />
                    <View>
                        <Text style={[styles.title, { color: colors.textPrimary }]}>STOCK FII SCREENER</Text>
                        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>FILTER & ANALYZE INSTITUTIONAL SHAREHOLDINGS</Text>
                    </View>
                </View>

                <View style={styles.actionsGroup}>
                    <TouchableOpacity 
                        style={[styles.iconBtn, { backgroundColor: colors.btnBg }]} 
                        onPress={() => setIpModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="wifi-outline" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconBtn, { backgroundColor: colors.btnBg }]} 
                        onPress={toggleTheme}
                        activeOpacity={0.7}
                    >
                        <Ionicons name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* US & SG Market Summary Cards */}
            <View style={styles.marketCardsRow}>
                <TouchableOpacity 
                    style={[styles.marketCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                    onPress={() => onOpenSectorModal('US', usMarket)}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.marketTitle, { color: colors.textSecondary }]}>US MARKET</Text>
                    {renderMarketValue(usMarket)}
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.marketCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                    onPress={() => onOpenSectorModal('Singapore', sgMarket)}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.marketTitle, { color: colors.textSecondary }]}>SINGAPORE</Text>
                    {renderMarketValue(sgMarket)}
                </TouchableOpacity>
            </View>

            {/* Server IP Config Modal */}
            <Modal
                visible={ipModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIpModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                        <Text style={[styles.modalTitleText, { color: colors.textPrimary }]}>Backend Server IP Configuration</Text>
                        <Text style={[styles.modalDescText, { color: colors.textSecondary }]}>
                            Enter your PC's IP address (e.g. http://192.168.1.15:3000) so Expo Go can connect to server.js:
                        </Text>
                        <TextInput 
                            style={[styles.ipInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                            value={tempUrl}
                            onChangeText={setTempUrl}
                            placeholder="http://192.168.x.x:3000"
                            placeholderTextColor={colors.textSecondary}
                            autoCapitalize="none"
                        />
                        <View style={styles.modalBtnsRow}>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { backgroundColor: colors.btnBg }]} 
                                onPress={() => setIpModalVisible(false)}
                            >
                                <Text style={{ color: colors.textPrimary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.modalBtn, { backgroundColor: colors.accentColor }]} 
                                onPress={handleSaveUrl}
                            >
                                <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Save & Connect</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    headerContainer: {
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    brandGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoIcon: {
        width: 12,
        height: 28,
        borderRadius: 2,
        marginRight: 10,
    },
    title: {
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    subtitle: {
        fontSize: 9,
        fontWeight: '600',
        marginTop: 2,
    },
    actionsGroup: {
        flexDirection: 'row',
        gap: 8,
    },
    iconBtn: {
        width: 36,
        height: 36,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    marketCardsRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 14,
    },
    marketCard: {
        flex: 1,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        borderWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    marketTitle: {
        fontSize: 11,
        fontWeight: '700',
    },
    marketValueText: {
        fontSize: 12,
        fontWeight: '800',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalBox: {
        width: '100%',
        borderRadius: 12,
        borderWidth: 1,
        padding: 20,
    },
    modalTitleText: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    modalDescText: {
        fontSize: 12,
        marginBottom: 16,
        lineHeight: 18,
    },
    ipInput: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        marginBottom: 16,
    },
    modalBtnsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    modalBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    }
});
