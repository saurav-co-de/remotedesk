/**
 * fileHandlers.js — Chunked file transfer over Socket.io
 *
 * Flow:
 *  1. Sender emits file:init with metadata
 *  2. Receiver accepts/rejects → file:accept or file:reject
 *  3. Sender streams file:chunk events
 *  4. Sender emits file:complete when done
 *  5. Receiver reassembles and saves
 */

const logger = require('../utils/logger');
const config = require('../config');

const CHUNK_SIZE = 256 * 1024; // 256KB per chunk
const MAX_FILE_SIZE = config.maxFileSizeMb * 1024 * 1024;

// In-memory transfer state (use Redis in production)
const activeTransfers = new Map();

module.exports = function fileHandlers(io, socket) {

  // ── 1. Sender announces a new file transfer ──────────────
  socket.on('file:init', ({ sessionId, transferId, fileName, fileSize, mimeType }) => {
    if (fileSize > MAX_FILE_SIZE) {
      socket.emit('file:error', { transferId, error: `File too large (max ${config.maxFileSizeMb}MB)` });
      return;
    }

    activeTransfers.set(transferId, {
      fileName, fileSize, mimeType,
      receivedChunks: 0,
      totalChunks: Math.ceil(fileSize / CHUNK_SIZE),
      senderSocketId: socket.id,
      sessionId,
    });

    // Forward to partner
    socket.to(sessionId).emit('file:incoming', {
      transferId,
      fileName,
      fileSize,
      mimeType,
      fromDeviceId: socket.deviceId,
    });

    logger.info(`[File] Transfer ${transferId} initiated: ${fileName} (${fileSize} bytes)`);
  });

  // ── 2. Receiver accepts ───────────────────────────────────
  socket.on('file:accept', ({ sessionId, transferId }) => {
    socket.to(sessionId).emit('file:accepted', { transferId });
  });

  // ── 3. Receiver rejects ───────────────────────────────────
  socket.on('file:reject', ({ sessionId, transferId }) => {
    socket.to(sessionId).emit('file:rejected', { transferId });
    activeTransfers.delete(transferId);
  });

  // ── 4. Sender streams a chunk ────────────────────────────
  socket.on('file:chunk', ({ sessionId, transferId, chunkIndex, data }) => {
    const transfer = activeTransfers.get(transferId);
    if (!transfer) return;

    transfer.receivedChunks++;

    // Forward chunk to partner
    socket.to(sessionId).emit('file:chunk', { transferId, chunkIndex, data });

    // Send progress back to sender
    const progress = Math.round((transfer.receivedChunks / transfer.totalChunks) * 100);
    socket.emit('file:progress', { transferId, progress });
  });

  // ── 5. Transfer complete ──────────────────────────────────
  socket.on('file:complete', ({ sessionId, transferId }) => {
    socket.to(sessionId).emit('file:complete', { transferId });
    activeTransfers.delete(transferId);
    logger.info(`[File] Transfer ${transferId} complete`);
  });

  // ── 6. Cancel transfer ────────────────────────────────────
  socket.on('file:cancel', ({ sessionId, transferId }) => {
    socket.to(sessionId).emit('file:cancelled', { transferId });
    activeTransfers.delete(transferId);
  });
};
