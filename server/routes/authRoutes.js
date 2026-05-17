const express = require('express');
const router = express.Router();
const {
  signupCitizen,
  signupMunicipality,
  signupHigherAuthority,
  verifyOTP,
  login,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Strict limit only on credential / signup endpoints — not on GET /me (used every navigation)
router.post('/signup/citizen', authLimiter, signupCitizen);
router.post('/signup/municipality', authLimiter, signupMunicipality);
router.post('/signup/higher-authority', authLimiter, signupHigherAuthority);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/login', authLimiter, login);
router.get('/me', protect, getMe);

module.exports = router;
