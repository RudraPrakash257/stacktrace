const { v4: uuidv4 } = require("uuid");
const { runWithContext } = require("../config/logger");

/**
 * Injects a unique X-Request-ID into every request.
 * If the client provides one, we honour it (useful for distributed tracing).
 * The ID is stored in AsyncLocalStorage so all logs for this request share it.
 */
const requestId = (req, res, next) => {
  const id = req.headers["x-request-id"] || uuidv4();
  req.requestId = id;
  res.setHeader("X-Request-ID", id);

  // Run the rest of the request inside a logging context
  runWithContext({ requestId: id }, next);
};

module.exports = requestId;
