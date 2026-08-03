import { Platform } from 'react-native';
import Constants from 'expo-constants';

const HARDCODED_API_URL = 'https://stock-market-app-np9r.onrender.com';

const extractIp = (str: any): string | null => {
    if (!str || typeof str !== 'string') return null;
    const match = str.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    return match ? match[0] : null;
};

const getEnvApiUrl = (): string | null => {
    if (process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim()) {
        return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    }
    return null;
};

const getAutoDetectedUrl = (): string => {
    try {
        const c = Constants as any;
        const candidates = [
            c.expoConfig?.extra?.apiUrl,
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

const isRunningInExpoGo = (): boolean => {
    return (Constants as any).appOwnership === 'expo';
};

const API_BASE_URL: string =
    getEnvApiUrl() ??
    (isRunningInExpoGo() ? getAutoDetectedUrl() : null) ??
    HARDCODED_API_URL;

export const initApiUrl = async (): Promise<string> => {
    return API_BASE_URL;
};

export const getApiUrl = (path: string = ''): string => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
};

export default {
    initApiUrl,
    getApiUrl
};

