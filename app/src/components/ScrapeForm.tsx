import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Switch } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ScrapeJobParams, SelectedFile } from '../types';

interface ScrapeFormProps {
    onSubmitJob: (params: ScrapeJobParams) => void;
    isSubmitting: boolean;
}

export default function ScrapeForm({ onSubmitJob, isSubmitting }: ScrapeFormProps) {
    const { colors } = useTheme();

    const [filterTags, setFilterTags] = useState<string>('Government of Singapore, Europacific Growth Fund, Goldman Sachs');
    const [textSymbols, setTextSymbols] = useState<string>('');
    const [useNifty100, setUseNifty100] = useState<boolean>(false);
    const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);

    const handlePickFile = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', 'text/csv'],
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];
                setSelectedFile({
                    uri: asset.uri,
                    name: asset.name || 'stocks.xlsx',
                    type: asset.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                });
                setUseNifty100(false);
            }
        } catch (err) {
            console.error('Document picking error:', err);
        }
    };

    const handleSubmit = () => {
        const filtersArray = filterTags.split(',').map(t => t.trim()).filter(Boolean);

        onSubmitJob({
            filters: filtersArray,
            file: selectedFile,
            symbols: textSymbols,
            useNifty100
        });
    };

    return (
        <View style={[styles.cardContainer, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            {/* Filter Tags Input */}
            <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>FII Investors to Match (comma separated):</Text>
                <TextInput 
                    style={[styles.textArea, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                    multiline
                    numberOfLines={2}
                    value={filterTags}
                    onChangeText={setFilterTags}
                />
            </View>

            {/* Document Picker */}
            <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Upload Excel / CSV File (Column A for symbols):</Text>
                <TouchableOpacity 
                    style={[styles.dropZone, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
                    onPress={handlePickFile}
                    activeOpacity={0.7}
                >
                    <Ionicons name="document-text-outline" size={24} color={colors.accentColor} style={{ marginBottom: 4 }} />
                    <Text style={[styles.dropZoneText, { color: colors.textSecondary }]}>
                        {selectedFile ? `SELECTED: ${selectedFile.name}` : 'TAP TO PICK EXCEL OR CSV FILE'}
                    </Text>
                </TouchableOpacity>
                {selectedFile ? (
                    <TouchableOpacity onPress={() => setSelectedFile(null)} style={styles.removeFileBtn}>
                        <Text style={{ color: colors.red, fontSize: 11, fontWeight: 'bold' }}>Remove Selected File</Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
                <Text style={[styles.dividerText, { color: colors.textSecondary }]}>OR</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
            </View>

            {/* Custom Symbols Input */}
            <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Paste Stock Symbols:</Text>
                <TextInput 
                    style={[styles.textArea, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.textPrimary }]}
                    multiline
                    numberOfLines={3}
                    placeholder="e.g. INFY, TCS, RELIANCE"
                    placeholderTextColor={colors.textSecondary}
                    value={textSymbols}
                    onChangeText={(val) => {
                        setTextSymbols(val);
                        if (val.trim()) setUseNifty100(false);
                    }}
                />
            </View>

            <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
                <Text style={[styles.dividerText, { color: colors.textSecondary }]}>OR</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
            </View>

            {/* Nifty 100 Checkbox Toggle */}
            <View style={styles.switchGroup}>
                <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
                    Scan Nifty 100 (Auto-downloaded daily)
                </Text>
                <Switch 
                    value={useNifty100}
                    onValueChange={(val) => {
                        setUseNifty100(val);
                        if (val) {
                            setSelectedFile(null);
                            setTextSymbols('');
                        }
                    }}
                    trackColor={{ false: colors.btnBg, true: colors.accentColor }}
                    thumbColor="#FFFFFF"
                />
            </View>

            {/* Submit Action Button */}
            <TouchableOpacity 
                style={[
                    styles.submitBtn, 
                    { backgroundColor: isSubmitting ? colors.btnBg : colors.accentColor }
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
                activeOpacity={0.8}
            >
                <Text style={styles.submitBtnText}>
                    {isSubmitting ? 'SCRAPING IN PROGRESS...' : 'START SCRAPING STREAM'}
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 16,
        marginHorizontal: 16,
        marginTop: 16,
    },
    formGroup: {
        marginBottom: 12,
    },
    label: {
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 6,
    },
    textArea: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        fontSize: 13,
        textAlignVertical: 'top',
    },
    dropZone: {
        borderWidth: 1,
        borderStyle: 'dashed',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dropZoneText: {
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    removeFileBtn: {
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 10,
    },
    dividerLine: {
        flex: 1,
        height: 1,
    },
    dividerText: {
        paddingHorizontal: 8,
        fontSize: 10,
        fontWeight: 'bold',
    },
    switchGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 8,
    },
    switchLabel: {
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
        marginRight: 10,
    },
    submitBtn: {
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
    },
    submitBtnText: {
        color: '#FFFFFF',
        fontWeight: '900',
        fontSize: 13,
        letterSpacing: 0.5,
    }
});
