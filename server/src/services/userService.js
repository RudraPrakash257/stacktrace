const bcryptjs = require('bcryptjs');
const userRepo = require('../repositories/userRepository');
const { toUserDTO, toUserRef } = require('../utils/dto');
const { NotFoundError, UnauthorizedError } = require('../utils/errors');

const getProfile = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) {
    throw new NotFoundError('User');
  }
  return toUserDTO(user);
};

const updateProfile = async (userId, dto) => {
  const updated = await userRepo.updateById(userId, dto);
  if (!updated) {
    throw new NotFoundError('User');
  }
  return toUserDTO(updated);
};

const uploadAvatar = async (userId, file) => {
  const updated = await userRepo.updateById(userId, { avatar: '/uploads/avatars/' + file.filename });
  if (!updated) {
    throw new NotFoundError('User');
  }
  return toUserDTO(updated);
};

const changePassword = async (userId, dto) => {
  const user = await userRepo.findById(userId, '+password');
  if (!user) {
    throw new NotFoundError('User');
  }
  
  const isValid = await bcryptjs.compare(dto.currentPassword, user.password);
  if (!isValid) {
    throw new UnauthorizedError('Current password is incorrect');
  }
  
  const hashedNewPassword = await bcryptjs.hash(dto.newPassword, 12);
  await userRepo.updateById(userId, { password: hashedNewPassword });
  // Invalidate ALL existing refresh token sessions on password change
  await userRepo.clearAllRefreshTokens(userId);
  
  return { message: 'Password changed' };
};

const searchUsers = async (query, limit) => {
  const users = await userRepo.searchUsers(query, limit);
  // Include email so the invite UI can show who is being invited
  return users.map(u => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    avatar: u.avatar || null,
  }));
};

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
  searchUsers
};
