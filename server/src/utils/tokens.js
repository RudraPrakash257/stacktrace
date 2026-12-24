const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const { UnauthorizedError } = require("./errors");

// ─── Access Token ─────────────────────────────────────────────────────────────

/**
 * Signs a short-lived access token.
 * Payload is minimal: only what every authenticated request needs.
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
      issuer: "stacktrace",
      audience: "stacktrace-api",
    }
  );
};

/**
 * Verifies an access token and returns its decoded payload.
 * Throws UnauthorizedError on invalid/expired tokens.
 */
const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
      issuer: "stacktrace",
      audience: "stacktrace-api",
    });
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new UnauthorizedError("Access token expired");
    }
    throw new UnauthorizedError("Invalid access token");
  }
};

// ─── Refresh Token ────────────────────────────────────────────────────────────

/**
 * Generates a cryptographically random refresh token (plain string returned to client).
 * We store the SHA-256 hash of this token in the DB — never the plain value.
 */
const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString("hex"); // 80 hex chars
};

/**
 * Hashes a refresh token with SHA-256 for storage.
 * Stored hash + sent plain token = same security model as password reset tokens.
 */
const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

/**
 * Generates a "family" ID — all rotations of a refresh token share one family.
 * When reuse is detected, the entire family is revoked.
 */
const generateTokenFamily = () => uuidv4();

/**
 * Calculates the absolute expiry Date for a refresh token.
 */
const getRefreshTokenExpiry = () => {
  const days = parseInt(
    (process.env.JWT_REFRESH_EXPIRES_IN || "7d").replace("d", ""),
    10
  );
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

module.exports = {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
  generateTokenFamily,
  getRefreshTokenExpiry,
};
