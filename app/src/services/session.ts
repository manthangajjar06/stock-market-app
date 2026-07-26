import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const SESSION_STORAGE_KEY = 'STOCK_SCREENER_SESSION_ID';

let currentSessionId: string | null = null;

export const getOrInitSessionId = async (): Promise<string> => {
    if (currentSessionId) {
        return currentSessionId;
    }

    try {
        const storedId = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (storedId) {
            currentSessionId = storedId;
            return currentSessionId;
        }
    } catch (e) {
        console.error('Failed to read sessionId from AsyncStorage:', e);
    }

    const newId = Crypto.randomUUID();
    currentSessionId = newId;

    try {
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, newId);
    } catch (e) {
        console.error('Failed to save sessionId to AsyncStorage:', e);
    }

    return currentSessionId;
};

export const getCachedSessionId = (): string | null => currentSessionId;
