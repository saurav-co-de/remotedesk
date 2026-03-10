/**
 * chatHandlers.js — In-session chat messages + notifications
 */
const logger = require('../utils/logger');

module.exports = function chatHandlers(io, socket) {

  // Send a text message within a session
  socket.on('chat:message', ({ sessionId, message, timestamp }) => {
    if (!message?.trim()) return;
    socket.to(sessionId).emit('chat:message', {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      fromDeviceId: socket.deviceId,
      message: message.trim().slice(0, 5000), // max 5000 chars
      timestamp: timestamp || Date.now(),
    });
  });

  // Typing indicator
  socket.on('chat:typing', ({ sessionId, isTyping }) => {
    socket.to(sessionId).emit('chat:typing', {
      fromDeviceId: socket.deviceId,
      isTyping,
    });
  });
};
