const { verifyAccessToken } = require("../utils/tokens");
const { UnauthorizedError } = require("../utils/errors");
const { als } = require("../config/logger");

/**
 * Verifies the Bearer access token from the Authorization header.
 * On success: attaches req.user = { id, email, role }
 * On failure: throws UnauthorizedError → caught by central error handler.
 *
 * Usage: router.get("/protected", authenticate, handler)
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("No token provided");
  }

  const token = authHeader.slice(7); // strip "Bearer "
  const payload = verifyAccessToken(token); // throws UnauthorizedError if invalid

  req.user = {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
  };

  // Inject userId into log context for this request
  const store = als.getStore();
  if (store) store.userId = payload.sub;

  next();
};

/**
 * Same as authenticate but does NOT throw if no token is present.
 * Useful for routes that are public but can be enhanced when authenticated.
 */
const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader?.startsWith("Bearer ")) return next();

  try {
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
  } catch {
    // Ignore invalid tokens on optional routes
  }
  next();
};

module.exports = { authenticate, optionalAuthenticate };
