const authService = require("../services/authService");
const asyncHandler = require("../utils/asyncHandler");
const userRepo = require("../repositories/userRepository");
const { toUserDTO } = require("../utils/dto");
const { NotFoundError } = require("../utils/errors");

// ─── Helpers ──────────────────────────────────────────────────────────────────

const REFRESH_COOKIE_NAME = "st_refresh_token";

const cookieOptions = (maxAge) => ({
  httpOnly: true,           // JS cannot access this cookie
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  maxAge,                   // milliseconds
  path: "/api/v1/auth",     // scoped to auth routes only
});

const setRefreshCookie = (res, token) => {
  const days = parseInt(
    (process.env.JWT_REFRESH_EXPIRES_IN || "7d").replace("d", ""),
    10
  );
  res.cookie(REFRESH_COOKIE_NAME, token, cookieOptions(days * 24 * 60 * 60 * 1000));
};

const clearRefreshCookie = (res) => {
  res.cookie(REFRESH_COOKIE_NAME, "", cookieOptions(0));
};

const getMeta = (req) => ({
  userAgent: req.headers["user-agent"],
  ip: req.ip,
});

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(
    req.body,
    getMeta(req)
  );
  setRefreshCookie(res, refreshToken);
  res.status(201).json({ success: true, data: { user, accessToken } });
});

/**
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(
    req.body,
    getMeta(req)
  );
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ success: true, data: { user, accessToken } });
});

/**
 * POST /api/v1/auth/refresh-token
 * Accepts refresh token from httpOnly cookie OR request body (for testing/mobile).
 */
const refreshToken = asyncHandler(async (req, res) => {
  const token =
    req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      code: "UNAUTHORIZED",
      message: "No refresh token provided",
    });
  }

  const { user, accessToken, refreshToken: newRefreshToken } =
    await authService.refreshToken(token, getMeta(req));

  setRefreshCookie(res, newRefreshToken);
  res.status(200).json({ success: true, data: { user, accessToken } });
});

/**
 * POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  const userId = req.user?.id; // may be undefined if called without auth

  await authService.logout(token, userId);
  clearRefreshCookie(res);
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

/**
 * GET /api/v1/auth/verify-email?token=...
 */
const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Verification token is required",
    });
  }
  const user = await authService.verifyEmail(token);
  res.status(200).json({ success: true, data: { user } });
});

/**
 * POST /api/v1/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  // Always respond with 200 to prevent email enumeration
  res.status(200).json({
    success: true,
    message: "If that email is registered, a reset link has been sent.",
  });
});

/**
 * POST /api/v1/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  await authService.resetPassword(token, password);
  res.status(200).json({
    success: true,
    message: "Password reset successful. Please log in with your new password.",
  });
});

/**
 * GET /api/v1/auth/me
 * Returns the current user from the access token payload.
 */
const me = asyncHandler(async (req, res) => {
  const user = await userRepo.findById(req.user.id);
  if (!user) {
    throw new NotFoundError("User");
  }
  res.status(200).json({ success: true, data: { user: toUserDTO(user) } });
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  me,
};