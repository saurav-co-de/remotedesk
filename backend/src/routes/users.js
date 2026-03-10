/**
 * routes/users.js — Stub for user account management
 */
const express = require('express');
const router = express.Router();

router.get('/me', (req, res) => {
  res.json({ message: 'User profile endpoint (implement with DB)' });
});

module.exports = router;
