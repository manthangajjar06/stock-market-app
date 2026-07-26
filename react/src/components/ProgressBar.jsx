import React from 'react';

export default function ProgressBar({ progress, progressText, isComplete }) {
    return (
        <div className="progress-container">
            <div className="progress-bar-bg">
                <div 
                    className={`progress-bar-fill ${isComplete ? 'progress-bar-fill--success' : ''}`}
                    style={{ width: `${progress}%` }}
                />
            </div>
            <p id="progressText">{progressText}</p>
        </div>
    );
}
