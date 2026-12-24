const Redis = require("ioredis");
const { logger } = require("./logger");

let client = null;
let isReady = false;

/**
 * Returns the Redis client if available, or null.
 * All callers must handle null gracefully (cache miss path).
 */
const getRedisClient = () => client;
const isRedisReady = () => isReady;

const connectRedis = () => {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    logger.warn(
      "REDIS_URL not set — Redis disabled. Caching and rate-limit storage will use in-memory fallback."
    );
    return null;
  }

  client = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
    retryStrategy: (times) => {
      if (times > 5) {
        logger.error("Redis: too many retries — giving up");
        return null; // stop retrying
      }
      const delay = Math.min(times * 200, 2000);
      return delay;
    },
  });

  client.on("connect", () => logger.info("Redis: connecting..."));
  client.on("ready", () => {
    isReady = true;
    logger.info("✅ Redis connected and ready");
  });
  client.on("error", (err) => {
    isReady = false;
    logger.error({ msg: "Redis error", err: err.message });
  });
  client.on("close", () => {
    isReady = false;
    logger.warn("Redis: connection closed");
  });
  client.on("reconnecting", (ms) =>
    logger.info(`Redis: reconnecting in ${ms}ms`)
  );

  return client;
};

module.exports = { connectRedis, getRedisClient, isRedisReady };
