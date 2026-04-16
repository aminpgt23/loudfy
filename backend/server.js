require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const compression= require('compression');
const rateLimit  = require('express-rate-limit');

const { connectDB } = require('./src/config/database');
const { redis }     = require('./src/config/redis');
const { errorHandler } = require('./src/middleware/errorHandler');
const logger = require('./src/utils/logger');

// Routes
const authRoutes     = require('./src/routes/auth');
const songsRoutes    = require('./src/routes/songs');
const albumsRoutes   = require('./src/routes/albums');
const searchRoutes   = require('./src/routes/search');
const playlistRoutes = require('./src/routes/playlists');
const meRoutes       = require('./src/routes/me');
const dlRoutes       = require('./src/routes/downloads');
const payRoutes      = require('./src/routes/payments');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & Parsers ────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev', { stream: { write: (msg) => logger.info(msg.trim()) } }));

// ─── Global Rate Limit ──────────────────────────────────────────
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));

// ─── Health Check ───────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── API Routes ─────────────────────────────────────────────────
app.use('/auth',       authRoutes);
app.use('/songs',      songsRoutes);
app.use('/albums',     albumsRoutes);    // Also handles /artists/*
app.use('/artists',    albumsRoutes);
app.use('/playlists',  playlistRoutes);
app.use('/me',         meRoutes);
app.use('/downloads',  dlRoutes);
app.use('/payments',   payRoutes);

// Search + discover (no prefix — already has /search, /trending, etc.)
app.use('/',           searchRoutes);

// ─── 404 handler ────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` }));

// ─── Error Handler ──────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────────
const start = async () => {
  await connectDB();
  app.listen(PORT, () => logger.info(`🚀 Loudfy API running on port ${PORT}`));
};

start().catch((err) => {
  logger.error('Startup error:', err);
  process.exit(1);
});

module.exports = app;
