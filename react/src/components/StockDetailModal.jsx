import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function StockDetailModal({ stock, onClose }) {
    const { theme } = useTheme();

    if (!stock) return null;

    const fii = parseFloat(stock.fiiPercent) || 0;
    const dii = parseFloat(stock.diiPercent) || 0;
    const govt = parseFloat(stock.govtPercent) || 0;
    const publicVal = parseFloat(stock.publicPercent) || 0;
    const promoter = parseFloat(stock.promoterPercent) || 0;

    const totalFD = (fii + dii).toFixed(2) + '%';
    const totalInst = (fii + dii + govt).toFixed(2) + '%';

    const hasExtendedData = (stock.publicPercent && stock.publicPercent !== 'N/A') || (stock.govtPercent && stock.govtPercent !== 'N/A');

    let labels = [];
    let dataValues = [];
    let themeColors = [];

    const isDark = theme === 'dark';

    if (hasExtendedData) {
        labels = ['FII %', 'DII %'];
        dataValues = [fii, dii];
        themeColors = isDark ? ['#F4F4F5', '#A1A1AA'] : ['#1A1A1A', '#52525B'];

        if (govt > 0) {
            labels.push('Govt %');
            dataValues.push(govt);
            themeColors.push(isDark ? '#3B82F6' : '#2563EB');
        }

        if (promoter > 0) {
            labels.push('Promoter %');
            dataValues.push(promoter);
            themeColors.push(isDark ? '#8B5CF6' : '#7C3AED');
        }

        if (publicVal > 0) {
            labels.push('Public %');
            dataValues.push(publicVal);
            themeColors.push(isDark ? '#3F3F46' : '#E4E4E7');
        }
    } else {
        const others = Math.max(0, 100 - (fii + dii));
        labels = ['FII %', 'DII %', 'Others %'];
        dataValues = [fii, dii, others];
        themeColors = isDark ? ['#F4F4F5', '#71717A', '#27272A'] : ['#1A1A1A', '#71717A', '#E4E4E7'];
    }

    const textColor = isDark ? '#F4F4F5' : '#1A1A1A';

    const chartData = {
        labels,
        datasets: [
            {
                data: dataValues,
                backgroundColor: themeColors,
                borderWidth: 0
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        plugins: {
            legend: {
                display: true,
                position: 'bottom',
                labels: {
                    boxWidth: 12,
                    padding: 8,
                    color: textColor,
                    font: {
                        family: 'Barlow',
                        weight: '500',
                        size: 11
                    }
                }
            }
        }
    };

    return (
        <div className="modal" onClick={onClose}>
            <div className="modal-content brutal-card" onClick={(e) => e.stopPropagation()}>
                <span className="close-btn" onClick={onClose} aria-label="Close">&times;</span>
                <h2 id="modalTitle">{stock.symbol}</h2>
                <div id="modalBody">
                    <div className="modal-chart-container">
                        <Doughnut data={chartData} options={chartOptions} />
                    </div>
                    <div className="modal-stats">
                        <p><strong>MARKET CAP:</strong> ₹ {stock.marketCap}</p>
                        <p><strong>FII %:</strong> {stock.fiiPercent}</p>
                        <p><strong>DII %:</strong> {stock.diiPercent}</p>
                        
                        {stock.govtPercent && stock.govtPercent !== 'N/A' && (
                            <p><strong>GOVERNMENT %:</strong> {stock.govtPercent}</p>
                        )}
                        
                        {stock.publicPercent && stock.publicPercent !== 'N/A' && (
                            <p><strong>PUBLIC %:</strong> {stock.publicPercent}</p>
                        )}

                        {stock.promoterPercent && stock.promoterPercent !== 'N/A' && (
                            <p><strong>PROMOTERS %:</strong> {stock.promoterPercent}</p>
                        )}

                        <p className="data-row--total">
                            <strong>TOTAL (F+D):</strong> <span className="value value--green">{totalFD}</span>
                        </p>

                        {govt > 0 && (
                            <p className="data-row--total" style={{ marginTop: '0.25rem', paddingTop: '0.25rem', borderTop: 'none' }}>
                                <strong>INSTITUTIONAL (F+D+G):</strong> <span className="value value--green">{totalInst}</span>
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
