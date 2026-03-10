/**
 * redisService.js — Redis client singleton with in-memory fallback
 *
 * When Redis is unavailable, all calls resolve against an in-memory store.
 */
const Redis = require('ioredis');
const config = require('../config');
const logger = require('../utils/logger');

// ── In-memory fallback store ──────────────────────────────────────
const memStore = new Map();
const memExpiry = new Map();

function memGet(key) {
  const exp = memExpiry.get(key);
  if (exp && Date.now() > exp) { memStore.delete(key); memExpiry.delete(key); return null; }
  return memStore.has(key) ? memStore.get(key) : null;
}

// ── Real Redis client (set after connectRedis) ────────────────────
let realClient = null;

// ── Exported redis object ────────────────────────────────────────
// Methods check for realClient, fall back to in-memory
const redis = {
  get(key) {
    if (realClient) return realClient.get(key);
    return Promise.resolve(memGet(key));
  },
  set(key, value) {
    if (realClient) return realClient.set(key, value);
    memStore.set(key, value);
    return Promise.resolve('OK');
  },
  setex(key, ttl, value) {
    if (realClient) return realClient.setex(key, ttl, value);
    memStore.set(key, value);
    memExpiry.set(key, Date.now() + ttl * 1000);
    return Promise.resolve('OK');
  },
  del(...keys) {
    if (realClient) return realClient.del(...keys);
    let n = 0;
    for (const k of keys.flat()) { if (memStore.delete(k)) { memExpiry.delete(k); n++; } }
    return Promise.resolve(n);
  },
  ping() {
    if (realClient) return realClient.ping();
    return Promise.resolve('PONG');
  },
};

// ── connectRedis — tries real Redis, falls back to in-memory ──────
async function connectRedis() {
  const client = new Redis(config.redisUrl, {
    password: config.redisPassword || undefined,
    retryStrategy: () => null,  // no retries
    lazyConnect: true,
    enableOfflineQueue: false,
  });

  // Suppress unhandled error events
  client.on('error', () => { });

  try {
    await client.connect();
    await client.ping();
    realClient = client;
    logger.info('✅ Redis connected');
  } catch (_err) {
    client.disconnect();
    logger.warn(
      '⚠️  Redis unavailable — using in-memory store ' +
      '(data resets on restart). Start Redis for full functionality.'
    );
  }

  return redis;
}

redis.connectRedis = connectRedis;

module.exports = redis;
