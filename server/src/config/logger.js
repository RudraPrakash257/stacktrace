const winston = require("winston");
const { AsyncLocalStorage } = require("async_hooks");

// AsyncLocalStorage holds per-request context (requestId, userId, etc.)
const als = new AsyncLocalStorage();

const { combine, timestamp, json, colorize, printf, errors } = winston.format;

const isDev = process.env.NODE_ENV !== "production";

// Inject correlation context into every log entry
const correlationFormat = winston.format((info) => {
  const store = als.getStore();
  if (store) {
    info.requestId = store.requestId;
    if (store.userId) info.userId = store.userId;
  }
  return info;
});

const devFormat = combine(
  errors({ stack: true }),
  timestamp({ format: "HH:mm:ss" }),
  colorize({ all: true }),
  printf(({ level, message, timestamp, requestId, stack }) => {
    const rid = requestId ? ` [${requestId}]` : "";
    return `${timestamp}${rid} ${level}: ${stack || message}`;
  })
);

const prodFormat = combine(
  errors({ stack: true }),
  correlationFormat(),
  timestamp(),
  json()
);

const logger = winston.createLogger({
  level: isDev ? "debug" : "info",
  format: isDev ? devFormat : prodFormat,
  transports: [new winston.transports.Console()],
  // In production you'd add a file or external transport:
  // new winston.transports.File({ filename: "logs/error.log", level: "error" })
});

// Convenience: run a function inside a logging context (sets requestId etc.)
const runWithContext = (context, fn) => als.run(context, fn);

// Stream for Morgan to pipe HTTP logs into Winston
const morganStream = {
  write: (message) => logger.http(message.trim()),
};

module.exports = { logger, runWithContext, morganStream, als };
