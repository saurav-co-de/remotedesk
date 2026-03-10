/**
 * sessionLogger.js — Logs session events to Redis + eventually DB
 */
const redis = require('./redisService');
const logger = require('../utils/logger');

const sessionLogger = {
  async start({ sessionId, hostDeviceId, remoteDeviceId }) {
    const record = {
      sessionId,
      hostDeviceId,
      remoteDeviceId,
      startedAt: Date.now(),
      status: 'active',
    };
    await redis.setex(`log:session:${sessionId}`, 60 * 60 * 24, JSON.stringify(record));
    logger.info(`[Session] Started: ${sessionId}`);
  },

  async end(sessionId, reason = 'unknown') {
    const raw = await redis.get(`log:session:${sessionId}`);
    if (!raw) return;
    const record = JSON.parse(raw);
    record.endedAt = Date.now();
    record.durationMs = record.endedAt - record.startedAt;
    record.status = 'ended';
    record.endReason = reason;
    await redis.setex(`log:session:${sessionId}`, 60 * 60 * 24 * 7, JSON.stringify(record));
    logger.info(`[Session] Ended: ${sessionId} (${Math.round(record.durationMs / 1000)}s)`);
  },

  async get(sessionId) {
    const raw = await redis.get(`log:session:${sessionId}`);
    return raw ? JSON.parse(raw) : null;
  },
};

module.exports = { sessionLogger };
