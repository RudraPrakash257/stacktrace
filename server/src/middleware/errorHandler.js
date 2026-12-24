const { AppError, ValidationError } = require("../utils/errors");
const { logger } = require("../config/logger");

/**
 * Central error handler — must be the LAST middleware registered in app.js.
 *
 * Responsibilities:
 * 1. Map operational AppError subclasses → clean JSON responses
 * 2. Map known Mongoose/JWT errors → appropriate AppErrors
 * 3. Log all errors with structured context
 * 4. Never leak stack traces or internal details in production
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // ── Mongoose / library error normalization ──────────────────────────────
  let error = err;

  // Mongoose CastError (invalid ObjectId)
  if (err.name === "CastError") {
    error = new AppError(`Invalid ${err.path}: ${err.value}`, 400, "CAST_ERROR");
    error.isOperational = true;
  }

  // Mongoose duplicate key (unique index violation)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    error = new AppError(
      `${field.charAt(0).toUpperCase() + field.slice(1)} already in use`,
      409,
      "CONFLICT"
    );
    error.isOperational = true;
  }

  // Mongoose ValidationError (schema-level)
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    error = new ValidationError("Validation failed", errors);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    error = new AppError("Invalid token", 401, "UNAUTHORIZED");
    error.isOperational = true;
  }
  if (err.name === "TokenExpiredError") {
    error = new AppError("Token expired", 401, "TOKEN_EXPIRED");
    error.isOperational = true;
  }

  // ── Status code resolution ───────────────────────────────────────────────
  const statusCode = error.statusCode || 500;
  const isOperational = error.isOperational === true;

  // ── Logging ──────────────────────────────────────────────────────────────
  if (statusCode >= 500) {
    logger.error({
      msg: "Unhandled error",
      err: {
        name: err.name,
        message: err.message,
        code: err.code,
        stack: err.stack,
      },
      requestId: req.requestId,
      method: req.method,
      path: req.path,
    });
  } else {
    logger.warn({
      msg: "Operational error",
      code: error.code,
      message: error.message,
      statusCode,
      requestId: req.requestId,
      method: req.method,
      path: req.path,
    });
  }

  // ── Response ─────────────────────────────────────────────────────────────
  const body = {
    success: false,
    code: error.code || "INTERNAL_ERROR",
    message:
      isOperational
        ? error.message
        : "An unexpected error occurred",
  };

  // Include field-level validation errors if present
  if (error instanceof ValidationError && error.errors?.length) {
    body.errors = error.errors;
  }

  // Include stack in development for non-operational errors
  if (process.env.NODE_ENV === "development" && !isOperational) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};

module.exports = errorHandler;
