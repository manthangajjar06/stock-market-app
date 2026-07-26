import React from 'react';

export default function FailedSection({ failedStocks, onRetry }) {
    if (!failedStocks || failedStocks.length === 0) return null;

    return (
        <div className="brutal-card failed-section">
            <div className="failed-header">
                <h3 className="failed-title">FAILED TO PROCESS ({failedStocks.length})</h3>
                <button className="btn-secondary btn-danger btn-small" onClick={onRetry}>
                    RETRY FAILED STOCKS
                </button>
            </div>
            <div className="failed-list">
                {failedStocks.join(', ')}
            </div>
        </div>
    );
}
