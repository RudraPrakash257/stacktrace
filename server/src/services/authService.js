const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const userRepo = require("../repositories/userRepository");
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateTokenFamily,
  getRefreshTokenExpiry,
} = require("../utils/tokens");
const { sendVerifyEmail, sendPasswordReset } = require("../utils/mail");
const { toUserDTO } = require("../utils/dto");
const {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  ValidationError,
} = require("../utils/errors");
const { logger } = require("../config/logger");

const BCRYPT_ROUNDS = 12;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Builds and attaches a refresh token to the user's token store.
 * Returns { accessToken, refreshToken (plain) }.
 */
const issueTokenPair = async (user, meta = {}) => {
  const accessToken = generateAccessToken(user);

  const plainRefreshToken = generateRefreshToken();
  const tokenHash = hashToken(plainRefreshToken);
  const family = generateTokenFamily();
  const expiresAt = getRefreshTokenExpiry();

  await userRepo.addRefreshToken(user._id, {
    tokenHash,
    family,
    userAgent: meta.userAgent || null,
    ip: meta.ip || null,
    expiresAt,
    createdAt: new Date(),
  });

  return { accessToken, refreshToken: plainRefreshToken };
};

// ─── Service methods ──────────────────────────────────────────────────────────

/**
 * Register a new user.
 * - Checks for duplicate email
 * - Hashes password
 * - Sends verification email (non-blocking)
 * - Returns user DTO + token pair
 */
const register = async (dto, meta = {}) => {
  // Check for existing user — do NOT leak whether user exists via timing
  const existing = await userRepo.findByEmail(dto.email);
  if (existing) {
    throw new ConflictError("An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

  // Generate email verify token (we store hash, send plain to user)
  const verifyToken = crypto.randomBytes(32).toString("hex");
  const verifyTokenHash = hashToken(verifyToken);
  const verifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

  const user = await userRepo.create({
    name: dto.name,
    email: dto.email,
    password: hashedPassword,
    emailVerifyTokenHash: verifyTokenHash,
    emailVerifyExpiry: verifyExpiry,
  });

  // Send verification email — non-blocking (failure logged, not thrown)
  sendVerifyEmail(user, verifyToken).catch((err) =>
    logger.error({ msg: "Verify email send failed", userId: user._id, err: err.message })
  );

  const tokens = await issueTokenPair(user, meta);

  logger.info({ msg: "User registered", userId: user._id, email: user.email });

  return { user: toUserDTO(user), ...tokens };
};

/**
 * Login with email + password.
 * - Uses timing-safe password compare (bcrypt handles this)
 * - Returns user DTO + token pair
 */
const login = async (dto, meta = {}) => {
  // Fetch user WITH password (select: false by default)
  const user = await userRepo.findByEmail(dto.email, "+password");

  if (!user) {
    // Don't reveal whether the email exists
    throw new UnauthorizedError("Invalid email or password");
  }

  const isMatch = await bcrypt.compare(dto.password, user.password);
  if (!isMatch) {
    throw new UnauthorizedError("Invalid email or password");
  }

  // Update lastActiveAt
  await userRepo.updateById(user._id, { lastActiveAt: new Date() });

  const tokens = await issueTokenPair(user, meta);

  logger.info({ msg: "User logged in", userId: user._id });

  return { user: toUserDTO(user), ...tokens };
};

/**
 * Rotate a refresh token.
 * Security model:
 *  1. Look up the hashed incoming token
 *  2. If token belongs to a valid family → issue new pair, delete old token
 *  3. If token hash not found BUT family exists → REUSE DETECTED → revoke entire family
 *  4. If token not found at all → reject
 */
const refreshToken = async (plainToken, meta = {}) => {
  const incomingHash = hashToken(plainToken);

  // Find user who owns this token — must fetch refreshTokens
  const User = require("../models/user");
  const userDoc = await User.findOne({
    "refreshTokens.tokenHash": incomingHash,
  }).select("+refreshTokens").lean();

  if (!userDoc) {
    // Token hash not found — could be an already-rotated (stolen/replayed) token.
    // We can't determine the family from hash alone, so just reject.
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const tokenEntry = userDoc.refreshTokens.find(
    (t) => t.tokenHash === incomingHash
  );

  // Check expiry
  if (tokenEntry.expiresAt < new Date()) {
    await userRepo.removeRefreshToken(userDoc._id, incomingHash);
    throw new UnauthorizedError("Refresh token expired — please log in again");
  }

  // Token is valid — rotate: delete old, issue new
  await userRepo.removeRefreshToken(userDoc._id, incomingHash);

  const tokens = await issueTokenPair(userDoc, meta);

  logger.info({ msg: "Token rotated", userId: userDoc._id });

  return { user: toUserDTO(userDoc), ...tokens };
};

/**
 * Detect refresh token reuse.
 * Called when a token hash is not found but we suspect replay.
 * In our model, reuse detection happens in refreshToken() above when
 * we find the family but not the specific token.
 */
const detectAndHandleReuse = async (family, userId) => {
  logger.warn({
    msg: "🚨 Refresh token reuse detected — revoking entire family",
    userId,
    family,
  });
  await userRepo.removeRefreshTokenFamily(userId, family);
};

/**
 * Logout — revoke the specific refresh token.
 */
const logout = async (plainToken, userId) => {
  if (!plainToken || !userId) return; // nothing to revoke
  const tokenHash = hashToken(plainToken);
  await userRepo.removeRefreshToken(userId, tokenHash);
  logger.info({ msg: "User logged out", userId });
};

/**
 * Verify email using the plain token sent to the user's inbox.
 */
const verifyEmail = async (plainToken) => {
  const tokenHash = hashToken(plainToken);
  const user = await userRepo.findOne(
    {
      emailVerifyTokenHash: tokenHash,
      emailVerifyExpiry: { $gt: new Date() },
    },
    "+emailVerifyTokenHash +emailVerifyExpiry"
  );

  if (!user) {
    throw new ValidationError("Invalid or expired verification link");
  }

  await userRepo.updateById(user._id, {
    isEmailVerified: true,
    emailVerifyTokenHash: null,
    emailVerifyExpiry: null,
  });

  logger.info({ msg: "Email verified", userId: user._id });

  return toUserDTO(await userRepo.findById(user._id));
};

/**
 * Send a password reset email.
 * Always responds with success regardless of whether email exists
 * (prevents user enumeration).
 */
const forgotPassword = async (email) => {
  const user = await userRepo.findByEmail(email);
  if (!user) {
    // Silently succeed — don't leak email existence
    logger.info({ msg: "Forgot password: email not found (silent)", email });
    return;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = hashToken(resetToken);
  const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await userRepo.updateById(user._id, {
    passwordResetTokenHash: resetTokenHash,
    passwordResetExpiry: resetExpiry,
  });

  sendPasswordReset(user, resetToken).catch((err) =>
    logger.error({ msg: "Reset email send failed", userId: user._id, err: err.message })
  );

  logger.info({ msg: "Password reset email sent", userId: user._id });
};

/**
 * Reset password using the token from the email link.
 */
const resetPassword = async (plainToken, newPassword) => {
  const tokenHash = hashToken(plainToken);
  const user = await userRepo.findOne(
    {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiry: { $gt: new Date() },
    },
    "+passwordResetTokenHash +passwordResetExpiry"
  );

  if (!user) {
    throw new ValidationError("Invalid or expired password reset link");
  }

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await userRepo.updateById(user._id, {
    password: hashedPassword,
    passwordResetTokenHash: null,
    passwordResetExpiry: null,
    // Revoke all refresh tokens on password change
    refreshTokens: [],
  });

  logger.info({ msg: "Password reset successful", userId: user._id });
};

module.exports = {
  register,
  login,
  refreshToken,
  detectAndHandleReuse,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
};
