/**
 * auth.js middleware — JWT verification
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

async function verifySocketToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = { requireAuth, verifySocketToken };
