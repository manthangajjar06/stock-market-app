// ============================================================
// Application entry point.
// Starts the Express server and mounts API routes.
// ============================================================

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const apiRoutes = require('./src/routes/api');

const app = express();
const port = process.env.PORT || 3000;

// Enable CORS for cross-domain Web (Vercel) & Mobile access
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Mount API routes
app.use(apiRoutes);

// Serve built React frontend from react/dist if available locally
const reactDistPath = path.join(__dirname, 'react', 'dist');
if (fs.existsSync(reactDistPath)) {
    app.use(express.static(reactDistPath));
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) return next();
        res.sendFile(path.join(reactDistPath, 'index.html'));
    });
}

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
