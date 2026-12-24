const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

/**
 * GET /healthz
 * Simple liveness probe — returns 200 if the process is running.
 * Does NOT check DB or external deps (that's /readyz).
 */
router.get("/healthz", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "stacktrace-api",
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /readyz
 * Readiness probe — returns 200 only when all critical deps are ready.
 * Used by Docker/K8s to determine when to start routing traffic.
 */
router.get("/readyz", (_req, res) => {
  const dbState = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const dbReady = dbState === 1;

  const status = dbReady ? "ready" : "unavailable";
  const httpStatus = dbReady ? 200 : 503;

  res.status(httpStatus).json({
    status,
    checks: {
      db: dbReady ? "connected" : "disconnected",
    },
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
