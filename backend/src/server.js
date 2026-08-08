/**
 * ============================================================================
 * URL SHORTENER EXPRESS BACKEND SERVER
 * ============================================================================
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./config/db');

const shortenRoutes = require('./routes/shorten');
const analyticsRoutes = require('./routes/analytics');
const redirectRoutes = require('./routes/redirect');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend integration
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api', shortenRoutes);
app.use('/api', analyticsRoutes);

// Mount redirect route at root path (GET /:shortCode)
// IMPORTANT: Must be mounted AFTER /api routes so /api paths are not mistaken as short codes
app.use('/', redirectRoutes);

// Global 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not Found', message: 'Route does not exist.' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

// Initialize Database & Start Express Server
initDb().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Express Server running on http://localhost:${PORT}`);
    });
}).catch(err => {
    console.error('❌ Database initialization failed:', err);
    process.exit(1);
});
