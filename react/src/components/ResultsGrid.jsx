import React, { useState } from 'react';
import StockCard from './StockCard';

export default function ResultsGrid({ results, onClear, onSelectStock }) {
    const [sortOption, setSortOption] = useState('none');

    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const handleExport = () => {
        if (!results || results.length === 0) return;
        const headers = ['Symbol', 'Market Cap (Cr)', 'FII %', 'DII %', 'Matched FIIs'];
        const rows = results.map(stock => [
            csvEscape(stock.symbol),
            csvEscape(stock.marketCap),
            csvEscape(stock.fiiPercent),
            csvEscape(stock.diiPercent),
            csvEscape(stock.fiiInvestorsFound)
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' + 
            [headers.map(csvEscape).join(','), ...rows.map(e => e.join(','))].join('\n');
            
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `fii_matched_stocks_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    let sortedResults = [...results];
    if (sortOption === 'mcapDesc') {
        sortedResults.sort((a, b) => (b.marketCapRaw || 0) - (a.marketCapRaw || 0));
    } else if (sortOption === 'fiiDesc') {
        sortedResults.sort((a, b) => (b.fiiPercentRaw || 0) - (a.fiiPercentRaw || 0));
    }

    if (!results || results.length === 0) return null;

    return (
        <div className="results-section">
            <div className="results-header">
                <h2>TOP MATCHES THIS MONTH ({results.length})</h2>
                <div className="results-controls">
                    <select 
                        value={sortOption} 
                        onChange={(e) => setSortOption(e.target.value)}
                    >
                        <option value="none">SORT BY</option>
                        <option value="mcapDesc">MARKET CAP</option>
                        <option value="fiiDesc">FII %</option>
                    </select>
                    <button className="btn-secondary btn-danger" onClick={onClear}>
                        CLEAR DASHBOARD
                    </button>
                    <button className="btn-secondary" onClick={handleExport}>
                        EXPORT CSV
                    </button>
                </div>
            </div>

            <div className="results-grid">
                {sortedResults.map((stock) => (
                    <StockCard 
                        key={stock.symbol} 
                        stock={stock} 
                        onClick={onSelectStock}
                    />
                ))}
            </div>
        </div>
    );
}
