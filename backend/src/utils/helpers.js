const crypto = require('crypto');

function generateSessionId() {
  return `sess_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { generateSessionId, sleep };
