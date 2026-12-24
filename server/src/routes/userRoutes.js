const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { avatarUpload } = require('../middleware/upload');
const { updateProfileSchema, changePasswordSchema, searchUsersSchema } = require('../validators/user.validator');

const router = express.Router();

router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', validate(updateProfileSchema), userController.updateMe);
router.post('/me/avatar', uploadLimiter, avatarUpload.single('avatar'), userController.uploadAvatar);
router.post('/me/change-password', validate(changePasswordSchema), userController.changePassword);

router.get('/search', validate(searchUsersSchema, 'query'), userController.searchUsers);
router.get('/:userId', userController.getUserById);

module.exports = router;
