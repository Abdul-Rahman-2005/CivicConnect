const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  changePassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const { logActivity } = require('../middleware/logger');

router.use(protect);

router.get('/profile', getProfile);
router.patch('/profile', upload.single('avatar'), logActivity('Update Profile', 'User'), updateProfile);
router.patch('/change-password', logActivity('Change Password', 'User'), changePassword);

module.exports = router;
