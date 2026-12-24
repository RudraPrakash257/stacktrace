const User = require("../models/user");
const escapeRegex = require("../utils/escapeRegex");

/**
 * UserRepository — the ONLY place in the codebase that calls Mongoose directly.
 * Services call this; controllers never touch Mongoose.
 *
 * All methods return plain lean objects or Mongoose documents as appropriate.
 * Never throws application-level errors — let the caller decide.
 */

/**
 * Find a user by email. Excludes soft-deleted by default (pre-query hook).
 * @param {string} email
 * @param {string} [extraSelect] - space-separated extra fields to select (e.g. "+password +refreshTokens")
 */
const findByEmail = (email, extraSelect = "") => {
  const query = User.findOne({ email: email.toLowerCase() });
  if (extraSelect) query.select(extraSelect);
  return query.lean();
};

/**
 * Find a user by ID.
 * @param {string} id
 * @param {string} [extraSelect]
 */
const findById = (id, extraSelect = "") => {
  const query = User.findById(id);
  if (extraSelect) query.select(extraSelect);
  return query.lean();
};

/**
 * Find a user by a specific field (e.g., emailVerifyTokenHash, passwordResetTokenHash).
 */
const findOne = (filter, extraSelect = "") => {
  const query = User.findOne(filter);
  if (extraSelect) query.select(extraSelect);
  return query.lean();
};

/**
 * Create a new user. Returns the saved document.
 * @param {object} dto
 */
const create = async (dto) => {
  const user = await User.create(dto);
  return user.toObject();
};

/**
 * Update a user by ID. Returns updated document.
 * @param {string} id
 * @param {object} patch
 */
const updateById = (id, patch) => {
  return User.findByIdAndUpdate(id, patch, { returnDocument: "after", runValidators: true }).lean();
};

/**
 * Push a refresh token entry to the user's refreshTokens array.
 */
const addRefreshToken = (userId, tokenDoc) => {
  return User.findByIdAndUpdate(
    userId,
    { $push: { refreshTokens: tokenDoc } },
    { new: true }
  ).lean();
};

/**
 * Remove a specific refresh token by its hash.
 */
const removeRefreshToken = (userId, tokenHash) => {
  return User.findByIdAndUpdate(
    userId,
    { $pull: { refreshTokens: { tokenHash } } }
  ).lean();
};

/**
 * Remove all refresh tokens in a given family (reuse detection — invalidate entire chain).
 */
const removeRefreshTokenFamily = (userId, family) => {
  return User.findByIdAndUpdate(
    userId,
    { $pull: { refreshTokens: { family } } }
  ).lean();
};

/**
 * Clear ALL refresh tokens for a user (full logout / password change).
 */
const clearAllRefreshTokens = (userId) => {
  return User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } }).lean();
};

/**
 * Soft-delete a user by setting deletedAt.
 */
const softDelete = (id) => {
  return User.findByIdAndUpdate(id, { deletedAt: new Date() }).lean();
};

/**
 * Search users by name or email (for project invite autocomplete).
 * @param {string} query
 * @param {number} limit
 */
const searchUsers = (query, limit = 10) => {
  const escaped = escapeRegex(query);
  return User.find({
    $or: [
      { name: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
    ],
  })
    .limit(limit)
    .lean();
};

module.exports = {
  findByEmail,
  findById,
  findOne,
  create,
  updateById,
  addRefreshToken,
  removeRefreshToken,
  removeRefreshTokenFamily,
  clearAllRefreshTokens,
  softDelete,
  searchUsers,
};
