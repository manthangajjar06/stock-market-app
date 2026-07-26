import React from 'react';

export default function SectorModal({ marketName, marketData, onClose }) {
    if (!marketName) return null;

    const sectors = marketData?.sectors || [];
    const isLoading = marketData?.loading;
    const isError = marketData?.error;

    return (
        <div className="modal" onClick={onClose}>
            <div className="modal-content brutal-card" onClick={(e) => e.stopPropagation()}>
                <span className="close-btn" onClick={onClose} aria-label="Close">&times;</span>
                <h2 style={{
                    color: 'var(--text-primary)',
                    marginBottom: '1rem',
                    borderBottom: '2px solid var(--text-primary)',
                    paddingBottom: '0.25rem',
                    display: 'inline-block',
                    fontSize: '1.25rem'
                }}>
                    {marketName} Sectors
                </h2>
                <div>
                    <div className="us-sector-list">
                        {isLoading && <div className="loading-text">Loading sectors...</div>}
                        {isError && <div className="loading-text" style={{ color: '#EF4444' }}>Failed to load sector data</div>}
                        {!isLoading && !isError && sectors.length === 0 && (
                            <div className="loading-text">No sector data available.</div>
                        )}
                        {!isLoading && !isError && sectors.map((sector, idx) => {
                            const val = sector.change;
                            const rounded = (Math.round(val * 100) / 100).toFixed(2);
                            const displayStr = (val > 0 ? '+' : '') + rounded + '%';
                            const colorClass = val > 0 ? 'value--green' : val < 0 ? 'value--red' : '';

                            return (
                                <div className="sector-item" key={idx}>
                                    <span className="sector-name" title={sector.name}>{sector.name}</span>
                                    <span className={`sector-val ${colorClass}`}>{displayStr}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
