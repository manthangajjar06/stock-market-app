import React from 'react';

export default function StockCard({ stock, onClick }) {
    const fiiVal = parseFloat(stock.fiiPercent) || 0;
    const diiVal = parseFloat(stock.diiPercent) || 0;
    const totalVal = (fiiVal + diiVal).toFixed(2) + '%';

    const handleBtnClick = (e) => {
        e.stopPropagation();
    };

    const screenerUrl = `https://www.screener.in/company/${stock.symbol}/`;
    const tvUrl = `https://www.tradingview.com/chart/?symbol=NSE:${encodeURIComponent(stock.symbol)}`;

    return (
        <div className="stock-card" onClick={() => onClick(stock)}>
            <div className="card-top">
                <h3>{stock.symbol}</h3>
            </div>
            <div className="card-bottom">
                <div className="data-row">
                    <span className="label">Market Cap</span>
                    <span className="value">₹ {stock.marketCap}</span>
                </div>
                <div className="data-row">
                    <span className="label">FII %</span>
                    <span className="value">{stock.fiiPercent}</span>
                </div>
                <div className="data-row">
                    <span className="label">DII %</span>
                    <span className="value">{stock.diiPercent}</span>
                </div>
                <div className="data-row data-row--total">
                    <span className="label label--bold">Total (F+D)</span>
                    <span className="value value--green">{totalVal}</span>
                </div>
                <div className="card-footer-row">
                    <div className="investors">
                        <div className="label">MATCHED:</div>
                        <div className="investors-list">{stock.fiiInvestorsFound}</div>
                    </div>
                    <div className="card-action-btns">
                        <a
                            href={screenerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="card-action-btn"
                            onClick={handleBtnClick}
                            title={`Open ${stock.symbol} on Screener.in`}
                        >
                            <img src="https://cdn-static.screener.in/favicon/favicon-32x32.00205914303a.png" alt="" className="action-btn-icon" />
                            <span>Screener</span>
                        </a>
                        <a
                            href={tvUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="card-action-btn"
                            onClick={handleBtnClick}
                            title={`Open ${stock.symbol} chart on TradingView`}
                        >
                            <img src="https://static.tradingview.com/static/images/favicon.ico" alt="" className="action-btn-icon" />
                            <span>TradingView</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}


