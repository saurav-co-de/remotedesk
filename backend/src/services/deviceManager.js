/**
 * deviceManager.js
 *
 * Manages device state in Redis:
 *  - Online/offline status
 *  - Socket ID mapping
 *  - Active session mapping
 *  - Pending connection requests
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const redis = require('./redisService');
const config = require('../config');
const logger = require('../utils/logger');

const DEVICE_TTL = 60 * 60 * 24; // 24 hours
const SESSION_PENDING_TTL = 60; // 60 seconds to respond

function generateDeviceId() {
  // Format: XXX XXX XXX (9 digits)
  const num = Math.floor(100000000 + Math.random() * 900000000).toString();
  return `${num.slice(0, 3)} ${num.slice(3, 6)} ${num.slice(6, 9)}`;
}

function generatePassword() {
  // Format: 5 alphanumeric chars
  return crypto.randomBytes(4).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 5);
}

const deviceManager = {
  /**
   * Create a new device record
   */
  async createDevice(deviceId) {
    const password = generatePassword();
    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    await redis.setex(
      `device:${deviceId}`,
      DEVICE_TTL,
      JSON.stringify({
        deviceId,
        hashedPassword,
        createdAt: Date.now(),
        online: false,
      })
    );

    return { deviceId, password }; // Return plain password ONCE
  },

  /**
   * Mark device as online and store socket ID
   */
  async setOnline(deviceId, socketId) {
    await redis.setex(`device:socket:${deviceId}`, DEVICE_TTL, socketId);
    await redis.setex(`device:online:${deviceId}`, DEVICE_TTL, '1');
    logger.debug(`[DeviceManager] ${deviceId} → online (socket: ${socketId})`);
  },

  /**
   * Mark device as offline
   */
  async setOffline(deviceId) {
    await redis.del(`device:socket:${deviceId}`);
    await redis.del(`device:online:${deviceId}`);
    logger.debug(`[DeviceManager] ${deviceId} → offline`);
  },

  /**
   * Get socket ID for a device
   */
  async getSocketId(deviceId) {
    return redis.get(`device:socket:${deviceId}`);
  },

  /**
   * Check if device is online
   */
  async isOnline(deviceId) {
    const val = await redis.get(`device:online:${deviceId}`);
    return val === '1';
  },

  /**
   * Verify device password
   */
  async verifyPassword(deviceId, password) {
    const raw = await redis.get(`device:${deviceId}`);
    if (!raw) return false;
    const device = JSON.parse(raw);
    return bcrypt.compare(password, device.hashedPassword);
  },

  /**
   * Store pending connection session
   */
  async setPendingSession(sessionId, data) {
    await redis.setex(
      `session:pending:${sessionId}`,
      SESSION_PENDING_TTL,
      JSON.stringify(data)
    );
  },

  async getPendingSession(sessionId) {
    const raw = await redis.get(`session:pending:${sessionId}`);
    return raw ? JSON.parse(raw) : null;
  },

  async deletePendingSession(sessionId) {
    await redis.del(`session:pending:${sessionId}`);
  },

  /**
   * Active session management
   */
  async createActiveSession(sessionId, data) {
    await redis.setex(
      `session:active:${sessionId}`,
      60 * 60 * 8, // 8 hours max
      JSON.stringify({ ...data, startedAt: Date.now() })
    );
  },

  async getActiveSession(deviceId) {
    return redis.get(`session:device:${deviceId}`);
  },

  async setActiveSession(deviceId, sessionId) {
    await redis.setex(`session:device:${deviceId}`, 60 * 60 * 8, sessionId);
  },

  async clearActiveSession(deviceId) {
    await redis.del(`session:device:${deviceId}`);
  },

  async deleteActiveSession(sessionId) {
    await redis.del(`session:active:${sessionId}`);
  },

  /**
   * Refresh password for a device
   */
  async refreshPassword(deviceId) {
    const password = generatePassword();
    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    const raw = await redis.get(`device:${deviceId}`);
    if (!raw) return null;

    const device = JSON.parse(raw);
    device.hashedPassword = hashedPassword;
    device.passwordRefreshedAt = Date.now();

    await redis.setex(`device:${deviceId}`, DEVICE_TTL, JSON.stringify(device));
    return password;
  },

  generateDeviceId,
};

module.exports = { deviceManager, generateDeviceId };
