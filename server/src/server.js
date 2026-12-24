/**
 * server.js — HTTP server lifecycle management.
 *
 * Responsibilities:
 * 1. Create the HTTP server (separating it from the Express app enables Socket.IO attachment)
 * 2. Connect to MongoDB and Redis
 * 3. Start listening
 * 4. Handle graceful shutdown (SIGTERM/SIGINT)
 *
 * Note: app.js exports a pure Express app; this file handles all side effects.
 */

require("dotenv").config();
// Env validation happens inside app.js — ensure it's loaded before anything else
const app = require("./app");

const http = require("http");
const { connectRedis } = require("./config/redis");
const connectDB = require("./config/db");
const { logger } = require("./config/logger");

const PORT = process.env.PORT || 5000;

// Create HTTP server (Socket.IO will attach to this in M4)
const server = http.createServer(app);

// ─── Startup ──────────────────────────────────────────────────────────────────

const start = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Connect to Redis (optional — graceful degradation if no REDIS_URL)
    connectRedis();

    server.listen(PORT, () => {
      logger.info({
        msg: `🚀 StackTrace API running`,
        port: PORT,
        env: process.env.NODE_ENV || "development",
        pid: process.pid,
      });
    });
  } catch (err) {
    logger.error({ msg: "Failed to start server", err: err.message });
    process.exit(1);
  }
};

// ─── Graceful shutdown ────────────────────────────────────────────────────────

const shutdown = async (signal) => {
  logger.info({ msg: `Received ${signal} — shutting down gracefully` });

  // Stop accepting new connections
  server.close(async () => {
    try {
      const mongoose = require("mongoose");
      await mongoose.connection.close();
      logger.info({ msg: "MongoDB connection closed" });

      const { getRedisClient } = require("./config/redis");
      const redis = getRedisClient();
      if (redis) {
        await redis.quit();
        logger.info({ msg: "Redis connection closed" });
      }

      logger.info({ msg: "Graceful shutdown complete" });
      process.exit(0);
    } catch (err) {
      logger.error({ msg: "Error during shutdown", err: err.message });
      process.exit(1);
    }
  });

  // Force exit if graceful shutdown takes too long
  setTimeout(() => {
    logger.error({ msg: "Forced shutdown after timeout" });
    process.exit(1);
  }, 10_000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Catch unhandled errors — log and exit (let process manager restart)
process.on("uncaughtException", (err) => {
  logger.error({ msg: "Uncaught exception", err: err.message, stack: err.stack });
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error({ msg: "Unhandled promise rejection", reason: String(reason) });
  process.exit(1);
});

start();

module.exports = server; // exported for testing
