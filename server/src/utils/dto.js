/**
 * DTO (Data Transfer Object) shapers.
 * These functions extract only the safe, intended fields from Mongoose documents.
 * Controllers must NEVER return raw .toObject() or lean docs directly.
 */

/**
 * Public user DTO — returned on login/register/me endpoints.
 * Excludes: password, refresh tokens, reset tokens, internal fields.
 */
const toUserDTO = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar || null,
  bio: user.bio || null,
  skills: user.skills || [],
  githubUrl: user.githubUrl || null,
  isEmailVerified: user.isEmailVerified,
  lastActiveAt: user.lastActiveAt || null,
  createdAt: user.createdAt,
});

/**
 * Minimal user reference — used when embedding user info inside other DTOs
 * (e.g., task assignee, comment author).
 */
const toUserRef = (user) => ({
  id: user._id.toString(),
  name: user.name,
  avatar: user.avatar || null,
});

module.exports = { toUserDTO, toUserRef };
