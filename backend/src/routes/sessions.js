/**
 * routes/sessions.js
 */
const express = require('express');
const { sessionLogger } = require('../services/sessionLogger');

const router = express.Router();

// GET /api/sessions/:sessionId
router.get('/:sessionId', async (req, res) => {
  const session = await sessionLogger.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json(session);
});

module.exports = router;
