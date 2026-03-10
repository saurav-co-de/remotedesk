/**
 * signalingHandlers.js
 *
 * Handles all WebRTC signaling events:
 *  - connection-request     (caller → callee)
 *  - connection-response    (callee → caller: accept/deny)
 *  - webrtc:offer           (caller → callee)
 *  - webrtc:answer          (callee → caller)
 *  - webrtc:ice-candidate   (both ways)
 *  - session:end            (either party)
 */

const logger = require('../utils/logger');
const { deviceManager } = require('../services/deviceManager');
const { sessionLogger } = require('../services/sessionLogger');
const { generateSessionId } = require('../utils/helpers');

module.exports = function signalingHandlers(io, socket) {

  // ── 1. Caller requests connection to a device ────────────
  socket.on('connection:request', async ({ targetDeviceId, password }) => {
    try {
      logger.info(`[Signaling] ${socket.deviceId} → requesting connection to ${targetDeviceId}`);

      // Find target device socket
      const targetSocketId = await deviceManager.getSocketId(targetDeviceId);
      if (!targetSocketId) {
        socket.emit('connection:error', { code: 'DEVICE_OFFLINE', message: 'Device is offline or not found' });
        return;
      }

      // Verify password
      const isValid = await deviceManager.verifyPassword(targetDeviceId, password);
      if (!isValid) {
        socket.emit('connection:error', { code: 'INVALID_PASSWORD', message: 'Incorrect password' });
        return;
      }

      // Create pending session
      const sessionId = generateSessionId();
      await deviceManager.setPendingSession(sessionId, {
        callerId: socket.deviceId,
        callerSocketId: socket.id,
        calleeId: targetDeviceId,
        calleeSocketId: targetSocketId,
        createdAt: Date.now(),
      });

      // Notify target device of incoming connection request
      io.to(targetSocketId).emit('connection:incoming', {
        sessionId,
        fromDeviceId: socket.deviceId,
        timestamp: Date.now(),
      });

      // Inform caller that request was sent
      socket.emit('connection:pending', { sessionId, targetDeviceId });
    } catch (err) {
      logger.error('connection:request error:', err);
      socket.emit('connection:error', { code: 'SERVER_ERROR', message: 'Server error' });
    }
  });

  // ── 2. Target device accepts or denies ───────────────────
  socket.on('connection:respond', async ({ sessionId, accepted }) => {
    try {
      const session = await deviceManager.getPendingSession(sessionId);
      if (!session) {
        socket.emit('connection:error', { code: 'SESSION_NOT_FOUND', message: 'Session not found or expired' });
        return;
      }

      if (!accepted) {
        // Denied
        io.to(session.callerSocketId).emit('connection:denied', { sessionId });
        await deviceManager.deletePendingSession(sessionId);
        return;
      }

      // Accepted — elevate to active session
      await deviceManager.createActiveSession(sessionId, session);
      await deviceManager.setActiveSession(session.callerId, sessionId);
      await deviceManager.setActiveSession(session.calleeId, sessionId);

      // Put both sockets in a session room
      const callerSocket = io.sockets.sockets.get(session.callerSocketId);
      if (callerSocket) callerSocket.join(sessionId);
      socket.join(sessionId);

      // Tell caller that access was granted — they should now send WebRTC offer
      io.to(session.callerSocketId).emit('connection:accepted', {
        sessionId,
        role: 'caller', // caller sends offer
      });

      // Tell callee their role
      socket.emit('connection:accepted', {
        sessionId,
        role: 'callee', // callee waits for offer then sends answer
      });

      logger.info(`[Signaling] Session ${sessionId} established between ${session.callerId} ↔ ${session.calleeId}`);

      // Log session start
      await sessionLogger.start({
        sessionId,
        hostDeviceId: session.calleeId,
        remoteDeviceId: session.callerId,
      });
    } catch (err) {
      logger.error('connection:respond error:', err);
    }
  });

  // ── 3. WebRTC Offer (caller → callee) ───────────────────
  socket.on('webrtc:offer', async ({ sessionId, offer }) => {
    socket.to(sessionId).emit('webrtc:offer', { sessionId, offer });
    logger.debug(`[WebRTC] Offer forwarded for session ${sessionId}`);
  });

  // ── 4. WebRTC Answer (callee → caller) ──────────────────
  socket.on('webrtc:answer', async ({ sessionId, answer }) => {
    socket.to(sessionId).emit('webrtc:answer', { sessionId, answer });
    logger.debug(`[WebRTC] Answer forwarded for session ${sessionId}`);
  });

  // ── 5. ICE Candidates (both directions) ─────────────────
  socket.on('webrtc:ice-candidate', async ({ sessionId, candidate }) => {
    socket.to(sessionId).emit('webrtc:ice-candidate', { candidate });
  });

  // ── 6. Session end ───────────────────────────────────────
  socket.on('session:end', async ({ sessionId, reason = 'user-ended' }) => {
    try {
      socket.to(sessionId).emit('session:ended', { reason, endedBy: socket.deviceId });

      const session = await deviceManager.getActiveSession(socket.deviceId);
      if (session) {
        await deviceManager.clearActiveSession(session.callerId);
        await deviceManager.clearActiveSession(session.calleeId);
        await deviceManager.deleteActiveSession(sessionId);
      }

      await sessionLogger.end(sessionId, reason);
      logger.info(`[Signaling] Session ${sessionId} ended (reason: ${reason})`);
    } catch (err) {
      logger.error('session:end error:', err);
    }
  });

  // ── 7. Keepalive / heartbeat ────────────────────────────
  socket.on('session:heartbeat', ({ sessionId }) => {
    socket.to(sessionId).emit('session:heartbeat');
  });
};
