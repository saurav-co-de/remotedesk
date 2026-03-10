require('dotenv').config();

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV !== 'production',
  port: parseInt(process.env.PORT, 10) || 3001,

  // Database
  databaseUrl: process.env.DATABASE_URL,

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  redisPassword: process.env.REDIS_PASSWORD,

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,

  // CORS
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  // WebRTC / TURN
  turnServerUrl: process.env.TURN_SERVER_URL || 'turn:localhost:3478',
  turnUsername: process.env.TURN_USERNAME || 'remotedesk',
  turnPassword: process.env.TURN_PASSWORD || 'turnpassword',
  stunServerUrl: process.env.STUN_SERVER_URL || 'stun:stun.l.google.com:19302',

  // Files
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 2048,

  // Sessions
  sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES, 10) || 30,
  maxConcurrentSessions: parseInt(process.env.MAX_CONCURRENT_SESSIONS, 10) || 10,

  // 2FA
  totpIssuer: process.env.TOTP_ISSUER || 'RemoteDesk',
};

// Validate required fields in production
if (config.nodeEnv === 'production') {
  const required = ['DATABASE_URL', 'JWT_SECRET', 'REDIS_URL'];
  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
}

module.exports = config;
