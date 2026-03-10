const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const config = require('./config');
const logger = require('./utils/logger');
const { initSocket } = require('./socket');
const { connectRedis } = require('./services/redisService');

// ── Routes ───────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const deviceRoutes = require('./routes/devices');
const sessionRoutes = require('./routes/sessions');
const userRoutes = require('./routes/users');

const app = express();
const server = http.createServer(app);

// ── Middleware ───────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false, // Required for WebRTC
}));
app.use(compression());
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Static file serving (uploaded files) ─────────────────
app.use('/uploads', express.static(config.uploadDir));

// ── Health check ─────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
  });
});

// ── API Routes ───────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/users', userRoutes);

// ── WebRTC ICE configuration endpoint ────────────────────
app.get('/api/ice-config', (req, res) => {
  res.json({
    iceServers: [
      { urls: config.stunServerUrl },
      {
        urls: config.turnServerUrl,
        username: config.turnUsername,
        credential: config.turnPassword,
      },
    ],
    iceTransportPolicy: 'all',
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  });
});

// ── Error handler ────────────────────────────────────────
app.use((err, req, res, _next) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: config.isDev ? err.message : 'Internal server error',
    ...(config.isDev && { stack: err.stack }),
  });
});

// ── 404 handler ──────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Initialize Socket.io ─────────────────────────────────
// (initSocket is called inside start() after Redis is ready)

// ── Start server ─────────────────────────────────────────
async function start() {
  try {
    await connectRedis();

    // Initialize Socket.io after Redis is ready
    initSocket(server);

    server.listen(config.port, () => {
      logger.info(`🚀 RemoteDesk backend running on port ${config.port}`);
      logger.info(`   Environment: ${config.nodeEnv}`);
      logger.info(`   Frontend:    ${config.frontendUrl}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = { app, server };
