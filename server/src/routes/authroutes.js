const express = require("express");
const router = express.Router();

const authController = require("../controllers/authcontroller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/authenticate");
const {
  authLimiter,
  passwordResetLimiter,
} = require("../middleware/rateLimiter");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validators/auth.validator");

// ─── Public routes ────────────────────────────────────────────────────────────

// POST /api/v1/auth/register
router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  authController.register
);

// POST /api/v1/auth/login
router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  authController.login
);

// POST /api/v1/auth/refresh-token
// Reads refresh token from httpOnly cookie or body
router.post("/refresh-token", authController.refreshToken);

// GET /api/v1/auth/verify-email?token=xxx
router.get("/verify-email", authController.verifyEmail);

// POST /api/v1/auth/forgot-password
router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

// POST /api/v1/auth/reset-password
router.post(
  "/reset-password",
  passwordResetLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

// ─── Protected routes ─────────────────────────────────────────────────────────

// POST /api/v1/auth/logout
router.post("/logout", authenticate, authController.logout);

// GET /api/v1/auth/me
router.get("/me", authenticate, authController.me);

module.exports = router;