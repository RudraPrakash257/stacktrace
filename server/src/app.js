// Load and validate env FIRST — before anything else that reads process.env
require("dotenv").config();
require("./config/env"); // validates env schema; exits on invalid config

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");

const { logger, morganStream } = require("./config/logger");
const requestId = require("./middleware/requestId");
const errorHandler = require("./middleware/errorHandler");
const healthRoutes = require("./routes/healthRoutes");
const apiV1Router = require("./routes/index");

const app = express();

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: process.env.NODE_ENV === "production",
    crossOriginEmbedderPolicy: process.env.NODE_ENV === "production",
  })
);

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, mobile apps)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true, // Required for httpOnly cookie exchange
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID", "RateLimit-Limit", "RateLimit-Remaining"],
  })
);

// ─── Request parsing ──────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// ─── NoSQL injection sanitization ─────────────────────────────────────────────
// express-mongo-sanitize's middleware tries to assign req.query which is a
// read-only getter in Express 5. We manually sanitize only req.body here.
app.use((req, _res, next) => {
  if (req.body) {
    req.body = mongoSanitize.sanitize(req.body, { replaceWith: "_" });
  }
  next();
});

// ─── Correlation ID + logging context ─────────────────────────────────────────
app.use(requestId);

// ─── HTTP request logging ─────────────────────────────────────────────────────
const morganFormat =
  process.env.NODE_ENV === "production"
    ? ":method :url :status :res[content-length] - :response-time ms"
    : "dev";

app.use(morgan(morganFormat, { stream: morganStream }));

// ─── Trust proxy (for accurate IP behind load balancer/nginx) ─────────────────
app.set("trust proxy", 1);

// ─── Static file serving ──────────────────────────────────────────────────────
// Serve uploaded avatars (absolute path to prevent cwd-dependent issues)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health checks — no rate limiting on these
app.use("/", healthRoutes);

// Versioned API
app.use("/api/v1", apiV1Router);

// 404 handler for unmatched routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: "The requested route does not exist",
  });
});

// ─── Central error handler (MUST be last) ────────────────────────────────────
app.use(errorHandler);

module.exports = app;