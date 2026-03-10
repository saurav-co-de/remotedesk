/**
 * routes/auth.js — Registration, login, 2FA, token refresh
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const { body, validationResult } = require('express-validator');
const config = require('../config');
const { deviceManager } = require('../services/deviceManager');
const logger = require('../utils/logger');

const router = express.Router();

// POST /api/auth/register-device
// Creates a new device ID + password (no user account needed for basic use)
router.post('/register-device', async (req, res) => {
  try {
    const deviceId = deviceManager.generateDeviceId();
    const { password } = await deviceManager.createDevice(deviceId);

    res.json({
      deviceId,
      password,
      message: 'Device registered. Share this ID and password to allow remote connections.',
    });
  } catch (err) {
    logger.error('register-device error:', err);
    res.status(500).json({ error: 'Failed to register device' });
  }
});

// POST /api/auth/refresh-password
// Generates a new password for the device
router.post('/refresh-password', async (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

  const password = await deviceManager.refreshPassword(deviceId);
  if (!password) return res.status(404).json({ error: 'Device not found' });

  res.json({ password });
});

// POST /api/auth/2fa/setup — Generate TOTP secret + QR code
router.post('/2fa/setup', async (req, res) => {
  const { deviceId } = req.body;

  const secret = speakeasy.generateSecret({
    name: `${config.totpIssuer} (${deviceId})`,
    issuer: config.totpIssuer,
    length: 20,
  });

  const qrCode = await qrcode.toDataURL(secret.otpauth_url);

  res.json({
    secret: secret.base32,
    qrCode,
    otpauthUrl: secret.otpauth_url,
  });
});

// POST /api/auth/2fa/verify
router.post('/2fa/verify', async (req, res) => {
  const { secret, token } = req.body;

  const verified = speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1,
  });

  res.json({ verified });
});

module.exports = router;
