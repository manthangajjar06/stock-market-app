import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: '2rem', textAlign: 'center', marginTop: '4rem' }}>
                    <div className="brutal-card" style={{ display: 'inline-block', padding: '2rem', maxWidth: '500px' }}>
                        <h2>SOMETHING WENT WRONG</h2>
                        <p style={{ margin: '1rem 0', color: 'var(--text-secondary)' }}>
                            An unexpected error occurred in the application.
                        </p>
                        <button 
                            className="btn-secondary" 
                            onClick={() => window.location.reload()}
                        >
                            REFRESH PAGE
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
