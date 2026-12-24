const rateLimit = require("express-rate-limit");
const { getRedisClient, isRedisReady } = require("../config/redis");

// Try to use Redis store for distributed rate limiting.
// Falls back to in-memory if Redis is unavailable.
const getStore = () => {
  if (isRedisReady()) {
    try {
      // express-rate-limit v7 compatible Redis store (manual implementation)
      // For full Redis store support, install `rate-limit-redis` in a later milestone
    } catch {
      // fall through to in-memory
    }
  }
  return undefined; // express-rate-limit defaults to MemoryStore
};

const defaultHandler = (req, res) => {
  res.status(429).json({
    success: false,
    code: "TOO_MANY_REQUESTS",
    message: "Too many requests — please slow down and try again later.",
    retryAfter: res.getHeader("Retry-After"),
  });
};

/**
 * Strict limiter for auth endpoints (login, register, forgot-password).
 * 10 attempts per 15 minutes per IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true, // Return RateLimit-* headers
  legacyHeaders: false,
  message: undefined, // use handler
  handler: defaultHandler,
  skip: () => process.env.NODE_ENV === "test",
  store: getStore(),
});

/**
 * General API limiter for all other endpoints.
 * 200 requests per minute per IP.
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: defaultHandler,
  skip: () => process.env.NODE_ENV === "test",
  store: getStore(),
});

/**
 * File upload limiter.
 * 20 uploads per 10 minutes per IP.
 */
const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: defaultHandler,
  skip: () => process.env.NODE_ENV === "test",
  store: getStore(),
});

/**
 * Password reset limiter — very strict.
 * 3 attempts per hour per IP.
 */
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  handler: defaultHandler,
  skip: () => process.env.NODE_ENV === "test",
  store: getStore(),
});

module.exports = {
  authLimiter,
  apiLimiter,
  uploadLimiter,
  passwordResetLimiter,
};
