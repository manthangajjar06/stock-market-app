import React, { useState, useRef } from 'react';

export default function ScrapeForm({ onSubmitJob, isSubmitting }) {
    const [filterTags, setFilterTags] = useState('Government of Singapore, Europacific Growth Fund, Goldman Sachs');
    const [textSymbols, setTextSymbols] = useState('');
    const [useNifty100, setUseNifty100] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
            setUseNifty100(false);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];
            if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                setSelectedFile(file);
                setUseNifty100(false);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const filtersArray = filterTags.split(',').map(t => t.trim()).filter(Boolean);
        
        onSubmitJob({
            filters: filtersArray,
            file: selectedFile,
            symbols: textSymbols,
            useNifty100
        });
    };

    return (
        <div className="input-section brutal-card">
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="filterTags">FII Investors to Match (comma separated):</label>
                    <textarea 
                        id="filterTags"
                        rows="2"
                        value={filterTags}
                        onChange={(e) => setFilterTags(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label>Upload Excel File (Column A for symbols):</label>
                    <div 
                        className={`file-drop-zone ${isDragOver ? 'dragover' : ''}`}
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        <span className="drop-zone-text">
                            {selectedFile ? `SELECTED: ${selectedFile.name}` : 'DRAG & DROP EXCEL FILE OR CLICK TO BROWSE'}
                        </span>
                        <input 
                            type="file" 
                            ref={fileInputRef}
                            accept=".xlsx, .xls" 
                            style={{ display: 'none' }}
                            onChange={handleFileChange}
                        />
                    </div>
                    {selectedFile && (
                        <div className="file-status">
                            SELECTED: <span>{selectedFile.name}</span>
                        </div>
                    )}
                </div>

                <div className="divider"><span>OR</span></div>

                <div className="form-group">
                    <label htmlFor="textSymbols">Paste Stock Symbols:</label>
                    <textarea 
                        id="textSymbols" 
                        rows="3" 
                        placeholder="e.g. INFY, TCS, RELIANCE"
                        value={textSymbols}
                        onChange={(e) => {
                            setTextSymbols(e.target.value);
                            if (e.target.value.trim()) setUseNifty100(false);
                        }}
                    />
                </div>

                <div className="divider"><span>OR</span></div>

                <div className="form-group nifty-checkbox-group">
                    <input 
                        type="checkbox" 
                        id="useNifty100"
                        checked={useNifty100}
                        onChange={(e) => {
                            setUseNifty100(e.target.checked);
                            if (e.target.checked) {
                                setSelectedFile(null);
                                setTextSymbols('');
                            }
                        }}
                    />
                    <label htmlFor="useNifty100" className="nifty-checkbox-label">
                        Scan Nifty 100 (Auto-downloaded daily)
                    </label>
                </div>

                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'SCRAPING IN PROGRESS...' : 'START SCRAPING STREAM'}
                </button>
            </form>
        </div>
    );
}
