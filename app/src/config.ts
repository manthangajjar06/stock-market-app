import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL_KEY = 'STOCK_SCREENER_CUSTOM_API_URL';

const extractIp = (str: any): string | null => {
    if (!str || typeof str !== 'string') return null;
    const match = str.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    return match ? match[0] : null;
};

const getDefaultApiUrl = (): string => {
    try {
        const c = Constants as any;
        const candidates = [
            c.expoConfig?.hostUri,
            c.linkingUri,
            c.experienceUrl,
            c.manifest2?.extra?.expoGo?.developer?.tool,
            c.manifest?.debuggerHost,
            c.manifest?.hostUri
        ];

        for (const candidate of candidates) {
            const ip = extractIp(candidate);
            if (ip) {
                return `http://${ip}:3000`;
            }
        }
    } catch (e) {
        console.error('Error auto-detecting host IP:', e);
    }

    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};

let API_BASE_URL: string = getDefaultApiUrl();

export const initApiUrl = async (): Promise<string> => {
    try {
        const savedUrl = await AsyncStorage.getItem(API_URL_KEY);
        if (savedUrl && savedUrl.trim()) {
            API_BASE_URL = savedUrl.trim().replace(/\/+$/, '');
        }
    } catch (e) {
        console.error('Failed to load saved API URL:', e);
    }
    return API_BASE_URL;
};

export const setCustomApiUrl = async (url: string): Promise<void> => {
    if (url && url.trim()) {
        API_BASE_URL = url.trim().replace(/\/+$/, '');
        try {
            await AsyncStorage.setItem(API_URL_KEY, API_BASE_URL);
        } catch (e) {
            console.error('Failed to persist API URL:', e);
        }
    }
};

export const getApiUrl = (path: string = ''): string => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
};

export default {
    initApiUrl,
    getApiUrl,
    setCustomApiUrl
};
