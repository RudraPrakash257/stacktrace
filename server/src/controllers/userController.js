const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');


const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  res.status(200).json({ success: true, data: { user } });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const user = await userService.uploadAvatar(req.user.id, req.file);
  res.status(200).json({ success: true, data: { user } });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await userService.changePassword(req.user.id, req.body);
  // Clear the refresh token cookie using same options as authController
  const REFRESH_COOKIE_NAME = 'st_refresh_token';
  res.cookie(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 0,
    path: '/api/v1/auth',
  });
  res.status(200).json({ success: true, data: result });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.params.userId);
  res.status(200).json({ success: true, data: { user } });
});

const searchUsers = asyncHandler(async (req, res) => {
  const users = await userService.searchUsers(req.query.q, req.query.limit);
  res.status(200).json({ success: true, data: { users } });
});

module.exports = {
  getMe,
  updateMe,
  uploadAvatar,
  changePassword,
  getUserById,
  searchUsers
};
