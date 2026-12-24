const { getRedisClient, isRedisReady } = require("../config/redis");
const { logger } = require("../config/logger");

const PREFIX = "st:"; // namespace all keys to avoid collisions

/**
 * Get a cached value. Returns null on cache miss or Redis unavailable.
 */
const get = async (key) => {
  if (!isRedisReady()) return null;
  try {
    const raw = await getRedisClient().get(PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn({ msg: "Cache get failed", key, err: err.message });
    return null;
  }
};

/**
 * Set a cached value with optional TTL (seconds). Default TTL: 5 minutes.
 */
const set = async (key, value, ttlSeconds = 300) => {
  if (!isRedisReady()) return;
  try {
    await getRedisClient().setex(
      PREFIX + key,
      ttlSeconds,
      JSON.stringify(value)
    );
  } catch (err) {
    logger.warn({ msg: "Cache set failed", key, err: err.message });
  }
};

/**
 * Delete a specific cache key.
 */
const del = async (key) => {
  if (!isRedisReady()) return;
  try {
    await getRedisClient().del(PREFIX + key);
  } catch (err) {
    logger.warn({ msg: "Cache del failed", key, err: err.message });
  }
};

/**
 * Delete all keys matching a glob pattern (e.g. "project:members:*").
 * Uses SCAN to avoid blocking the server with KEYS.
 */
const delPattern = async (pattern) => {
  if (!isRedisReady()) return;
  try {
    const redis = getRedisClient();
    let cursor = "0";
    do {
      const [nextCursor, keys] = await redis.scan(
        cursor,
        "MATCH",
        PREFIX + pattern,
        "COUNT",
        100
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== "0");
  } catch (err) {
    logger.warn({ msg: "Cache delPattern failed", pattern, err: err.message });
  }
};

/**
 * Cache-aside helper: returns cached value or calls loader and caches result.
 */
const remember = async (key, ttlSeconds, loader) => {
  const cached = await get(key);
  if (cached !== null) return cached;
  const fresh = await loader();
  await set(key, fresh, ttlSeconds);
  return fresh;
};

module.exports = { get, set, del, delPattern, remember };
