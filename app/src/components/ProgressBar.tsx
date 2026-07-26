import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface ProgressBarProps {
    progress: number;
    progressText: string;
    isComplete: boolean;
}

export default function ProgressBar({ progress, progressText, isComplete }: ProgressBarProps) {
    const { colors } = useTheme();

    const currentPercent = Math.min(100, Math.max(0, progress || 0));

    return (
        <View style={[styles.container, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            <View style={styles.textRow}>
                <Text style={[styles.statusText, { color: isComplete ? colors.green : colors.textPrimary }]} numberOfLines={2}>
                    {progressText || 'PROCESSING...'}
                </Text>
                <Text style={[styles.percentText, { color: colors.accentColor }]}>
                    {currentPercent}%
                </Text>
            </View>

            <View style={[styles.track, { backgroundColor: colors.btnBg }]}>
                <View 
                    style={[
                        styles.fill, 
                        { 
                            width: `${currentPercent}%`,
                            backgroundColor: isComplete ? colors.green : colors.accentColor 
                        }
                    ]} 
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 10,
        borderWidth: 1,
        padding: 14,
        marginHorizontal: 16,
        marginTop: 12,
    },
    textRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
        flex: 1,
        marginRight: 8,
    },
    percentText: {
        fontSize: 12,
        fontWeight: '900',
    },
    track: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: 4,
    }
});
