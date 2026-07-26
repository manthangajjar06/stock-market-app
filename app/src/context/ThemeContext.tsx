import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeColors, ThemeContextType, ThemeMode } from '../types';

const THEME_STORAGE_KEY = 'STOCK_SCREENER_THEME_MODE';

export const themeTokens: Record<ThemeMode, ThemeColors> = {
    dark: {
        bgPrimary: '#09090B',
        bgSecondary: '#18181B',
        cardBg: '#121215',
        cardBorder: '#27272A',
        textPrimary: '#F4F4F5',
        textSecondary: '#A1A1AA',
        accentColor: '#3B82F6',
        green: '#10B981',
        red: '#EF4444',
        btnBg: '#27272A',
        btnText: '#F4F4F5',
        inputBg: '#18181B',
        inputBorder: '#3F3F46',
    },
    light: {
        bgPrimary: '#F4F4F5',
        bgSecondary: '#FFFFFF',
        cardBg: '#FFFFFF',
        cardBorder: '#E4E4E7',
        textPrimary: '#18181B',
        textSecondary: '#71717A',
        accentColor: '#2563EB',
        green: '#059669',
        red: '#DC2626',
        btnBg: '#E4E4E7',
        btnText: '#18181B',
        inputBg: '#FFFFFF',
        inputBorder: '#D4D4D8',
    }
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<ThemeMode>('dark');

    useEffect(() => {
        AsyncStorage.getItem(THEME_STORAGE_KEY).then(savedTheme => {
            if (savedTheme === 'light' || savedTheme === 'dark') {
                setTheme(savedTheme);
            }
        }).catch(err => console.error('Failed to load saved theme:', err));
    }, []);

    const toggleTheme = () => {
        setTheme(prev => {
            const next = prev === 'dark' ? 'light' : 'dark';
            AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(err => console.error('Failed to save theme:', err));
            return next;
        });
    };

    const colors = themeTokens[theme];

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextType {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
