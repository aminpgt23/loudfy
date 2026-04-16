require('dotenv').config();
const Redis = require('ioredis');
const logger = require('../utils/logger');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

redis.on('connect',  () => logger.info('✅ Redis connected'));
redis.on('error',   (err) => logger.error('❌ Redis error:', err.message));
redis.on('reconnecting', () => logger.warn('⚠️ Redis reconnecting...'));

// Helper wrappers
const cache = {
  get: async (key) => {
    const val = await redis.get(key);
    return val ? JSON.parse(val) : null;
  },
  set: async (key, value, ttlSeconds = 300) => {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  },
  del: async (...keys) => redis.del(...keys),
  incr: async (key) => redis.incr(key),
  expire: async (key, ttl) => redis.expire(key, ttl),
  exists: async (key) => redis.exists(key),
};

module.exports = { redis, cache };
