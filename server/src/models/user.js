const mongoose = require("mongoose");
const validator = require("validator");

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true }, // SHA-256 hash of the plain token
    family: { type: String, required: true },    // UUID — shared across rotations
    userAgent: { type: String },
    ip: { type: String },
    createdAt: { type: Date },
    expiresAt: { type: Date, required: true },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    // ── Core identity ──────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [60, "Name must be at most 60 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: validator.isEmail,
        message: "Invalid email address",
      },
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // never returned in queries by default
    },

    // ── Role & permissions ─────────────────────────────────────────────────
    role: {
      type: String,
      enum: ["owner", "admin", "member", "viewer"],
      default: "member",
    },

    // ── Profile ────────────────────────────────────────────────────────────
    avatar: { type: String, default: null },
    bio: { type: String, maxlength: [500, "Bio must be at most 500 characters"], default: null },
    skills: [{ type: String, trim: true }],
    githubUrl: {
      type: String,
      default: null,
      validate: {
        validator: (v) => !v || validator.isURL(v, { host_whitelist: ["github.com"] }),
        message: "GitHub URL must be a valid github.com URL",
      },
    },
    location: { type: String, default: null },
    websiteUrl: { type: String, default: null },

    // ── Email verification ─────────────────────────────────────────────────
    isEmailVerified: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, select: false, default: null },
    emailVerifyExpiry: { type: Date, select: false, default: null },

    // ── Password reset ─────────────────────────────────────────────────────
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpiry: { type: Date, select: false, default: null },

    // ── Refresh tokens (stored as hashes) ─────────────────────────────────
    refreshTokens: {
      type: [refreshTokenSchema],
      select: false,
      default: [],
    },

    // ── Activity ───────────────────────────────────────────────────────────
    lastActiveAt: { type: Date, default: null },

    // ── Soft delete ────────────────────────────────────────────────────────
    deletedAt: { type: Date, default: null, select: false },
  },
  {
    timestamps: true,
    // Suppress __v from responses
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.emailVerifyTokenHash;
        delete ret.emailVerifyExpiry;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiry;
        delete ret.deletedAt;
        return ret;
      },
    },
  }
);

// ── Indexes ──────────────────────────────────────────────────────────────────
// Note: email index is created automatically by unique:true on the schema field
userSchema.index({ "refreshTokens.tokenHash": 1 });
userSchema.index({ emailVerifyTokenHash: 1 });
userSchema.index({ passwordResetTokenHash: 1 });
userSchema.index({ deletedAt: 1 }); // for soft-delete filtering

// ── Query helpers ─────────────────────────────────────────────────────────────

/**
 * Automatically exclude soft-deleted users from all find() queries.
 * Override with .find({ deletedAt: { $ne: null } }) when needed.
 */
userSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) {
    this.where({ deletedAt: null });
  }
});

module.exports = mongoose.model("User", userSchema);