/**
 * inputHandlers.js
 *
 * Relays remote input events and clipboard sync via signaling.
 * Actual input injection happens client-side (native agent / Electron).
 *
 * Events relayed:
 *  - input:mouse-move
 *  - input:mouse-click
 *  - input:mouse-scroll
 *  - input:key-down
 *  - input:key-up
 *  - clipboard:sync
 */

module.exports = function inputHandlers(io, socket) {

  // ── Mouse movement (high frequency - no logging) ────────
  socket.on('input:mouse-move', ({ sessionId, x, y, timestamp }) => {
    socket.to(sessionId).emit('input:mouse-move', { x, y, timestamp });
  });

  // ── Mouse click ──────────────────────────────────────────
  socket.on('input:mouse-click', ({ sessionId, x, y, button, type }) => {
    // button: 'left' | 'right' | 'middle'
    // type: 'down' | 'up' | 'click' | 'dblclick'
    socket.to(sessionId).emit('input:mouse-click', { x, y, button, type });
  });

  // ── Mouse scroll ─────────────────────────────────────────
  socket.on('input:mouse-scroll', ({ sessionId, deltaX, deltaY }) => {
    socket.to(sessionId).emit('input:mouse-scroll', { deltaX, deltaY });
  });

  // ── Key events ───────────────────────────────────────────
  socket.on('input:key-down', ({ sessionId, key, code, modifiers }) => {
    // modifiers: { ctrl, alt, shift, meta }
    socket.to(sessionId).emit('input:key-down', { key, code, modifiers });
  });

  socket.on('input:key-up', ({ sessionId, key, code }) => {
    socket.to(sessionId).emit('input:key-up', { key, code });
  });

  // ── Clipboard sync ───────────────────────────────────────
  socket.on('clipboard:sync', ({ sessionId, type, data }) => {
    // type: 'text' | 'image'
    // data: string (text) or base64 (image)
    socket.to(sessionId).emit('clipboard:sync', {
      type,
      data,
      fromDeviceId: socket.deviceId,
    });
  });

  // ── Display settings ─────────────────────────────────────
  socket.on('display:settings', ({ sessionId, resolution, scale }) => {
    socket.to(sessionId).emit('display:settings', { resolution, scale });
  });
};
