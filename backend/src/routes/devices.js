/**
 * routes/devices.js
 */
const express = require('express');
const { deviceManager } = require('../services/deviceManager');

const router = express.Router();

// GET /api/devices/:deviceId/status
router.get('/:deviceId/status', async (req, res) => {
  const { deviceId } = req.params;
  const online = await deviceManager.isOnline(deviceId);
  res.json({ deviceId, online });
});

module.exports = router;
