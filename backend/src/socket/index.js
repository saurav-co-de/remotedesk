const { Server } = require('socket.io');
const config = require('../config');
const logger = require('../utils/logger');
const { verifySocketToken } = require('../middleware/auth');
const signalingHandlers = require('./signalingHandlers');
const chatHandlers = require('./chatHandlers');
const fileHandlers = require('./fileHandlers');
const inputHandlers = require('./inputHandlers');
const { deviceManager } = require('../services/deviceManager');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: config.frontendUrl,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    maxHttpBufferSize: 50 * 1024 * 1024, // 50MB for file chunks
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  // ── Auth middleware ──────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const deviceId = socket.handshake.auth?.deviceId;

      if (token) {
        socket.user = await verifySocketToken(token);
      }

      // Device ID is always required
      if (!deviceId) {
        return next(new Error('Device ID required'));
      }

      socket.deviceId = deviceId;
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  // ── Connection handler ───────────────────────────────────
  io.on('connection', async (socket) => {
    logger.info(`Socket connected: ${socket.id} (device: ${socket.deviceId})`);

    // Register device as online
    await deviceManager.setOnline(socket.deviceId, socket.id);

    // ── Register all handlers ────────────────────────────
    signalingHandlers(io, socket);
    chatHandlers(io, socket);
    fileHandlers(io, socket);
    inputHandlers(io, socket);

    // ── Disconnect ───────────────────────────────────────
    socket.on('disconnect', async (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (reason: ${reason})`);
      await deviceManager.setOffline(socket.deviceId);

      // Notify any active session partners
      const sessionId = await deviceManager.getActiveSession(socket.deviceId);
      if (sessionId) {
        socket.to(sessionId).emit('session:partner-disconnected', {
          deviceId: socket.deviceId,
          reason,
        });
      }
    });
  });

  logger.info('✅ Socket.io initialized');
  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

module.exports = { initSocket, getIO };
