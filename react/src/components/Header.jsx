import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Header({ usMarket, sgMarket, onOpenSectorModal }) {
    const { theme, toggleTheme } = useTheme();

    const renderMarketValue = (marketData) => {
        if (!marketData || marketData.loading) return 'Loading...';
        if (marketData.error || marketData.marketChange === undefined) return 'N/A';
        const val = marketData.marketChange;
        const rounded = (Math.round(val * 100) / 100).toFixed(2);
        const displayStr = (val > 0 ? '+' : '') + rounded + '%';
        const colorClass = val > 0 ? 'value--green' : val < 0 ? 'value--red' : '';
        return <span className={colorClass}>{displayStr}</span>;
    };

    return (
        <header>
            <div className="header-main">
                <div className="brand-title-group">
                    <div className="header-logo-icon"></div>
                    <div>
                        <h1>STOCK FII SCREENER</h1>
                        <p>FILTER & ANALYZE INSTITUTIONAL SHAREHOLDING PATTERNS</p>
                    </div>
                </div>

                <div className="market-cards-container">
                    <div 
                        className="us-market-card brutal-card" 
                        onClick={() => onOpenSectorModal('US', usMarket)}
                    >
                        <span className="us-market-title">US MARKET</span>
                        <span className="us-market-value">
                            {renderMarketValue(usMarket)}
                        </span>
                    </div>

                    <div 
                        className="us-market-card brutal-card" 
                        onClick={() => onOpenSectorModal('Singapore', sgMarket)}
                    >
                        <span className="us-market-title">SINGAPORE</span>
                        <span className="us-market-value">
                            {renderMarketValue(sgMarket)}
                        </span>
                    </div>
                </div>

                <button 
                    id="themeToggle" 
                    className="theme-toggle-btn" 
                    onClick={toggleTheme}
                    aria-label="Toggle Theme"
                >
                    {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
            </div>
            <div className="header-divider"></div>
        </header>
    );
}
