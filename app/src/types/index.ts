export interface Stock {
    symbol: string;
    marketCap?: string;
    marketCapRaw?: number;
    fiiPercent?: string;
    fiiPercentRaw?: number;
    diiPercent?: string;
    promoterPercent?: string;
    govtPercent?: string;
    publicPercent?: string;
    fiiInvestorsFound?: string;
}

export interface Sector {
    name: string;
    change: number;
}

export interface MarketData {
    loading?: boolean;
    error?: boolean;
    marketChange?: number;
    sectors?: Sector[];
}

export interface SelectedFile {
    uri: string;
    name?: string;
    type?: string;
}

export interface ScrapeJobParams {
    filters: string[];
    file: SelectedFile | null;
    symbols: string;
    useNifty100: boolean;
}

export interface ProgressState {
    active: boolean;
    progress: number;
    text: string;
    isComplete: boolean;
}

export interface ThemeColors {
    bgPrimary: string;
    bgSecondary: string;
    cardBg: string;
    cardBorder: string;
    textPrimary: string;
    textSecondary: string;
    accentColor: string;
    green: string;
    red: string;
    btnBg: string;
    btnText: string;
    inputBg: string;
    inputBorder: string;
}

export type ThemeMode = 'dark' | 'light';

export interface ThemeContextType {
    theme: ThemeMode;
    toggleTheme: () => void;
    colors: ThemeColors;
}
