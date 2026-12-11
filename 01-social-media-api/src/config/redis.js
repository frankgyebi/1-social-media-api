/**
 * Redis client with safe fallback.
 * In dev/test without Redis, we degrade gracefully so the API still runs.
 *
 * Author: Frank Gyebi
 */
import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redis = null;
let redisAvailable = false;

export function getRedis() {
  return redisAvailable ? redis : null;
}

export async function connectRedis() {
  if (env.NODE_ENV === 'test') {
    // Tests mock redis explicitly when needed.
    return null;
  }

  try {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

    redis.on('error', (err) => {
      redisAvailable = false;
      logger.warn({ err: err.message }, 'Redis error');
    });

    redis.on('connect', () => {
      redisAvailable = true;
      logger.info('Redis connected');
    });

    await redis.connect();
    redisAvailable = true;
    return redis;
  } catch (err) {
    redisAvailable = false;
    logger.warn({ err: err.message }, 'Redis unavailable; continuing without cache');
    return null;
  }
}

export async function disconnectRedis() {
  if (redis) {
    try {
      await redis.quit();
    } catch {
      // ignore
    }
    redis = null;
    redisAvailable = false;
  }
}

/**
 * Small cache helper. Returns null on miss/unavailable.
 */
export async function cacheGet(key) {
  const client = getRedis();
  if (!client) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  const client = getRedis();
  if (!client) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // cache is best-effort
  }
}

export async function cacheDel(...keys) {
  const client = getRedis();
  if (!client || keys.length === 0) return;
  try {
    await client.del(...keys);
  } catch {
    // ignore
  }
}
