const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  getMe, 
  forgotPassword, 
  resetPassword, 
  verify2FA, 
  sendRegistrationOTP, 
  sendRegistrationMobileOTP,
  sendProfileEmailOTP,
  verifyProfileEmailOTP
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/register/send-otp', sendRegistrationOTP);
router.post('/register/send-mobile-otp', sendRegistrationMobileOTP);
router.post('/login', login);
router.post('/verify-2fa', verify2FA);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Profile verification routes
router.post('/profile/send-email-otp', protect, sendProfileEmailOTP);
router.post('/profile/verify-email-otp', protect, verifyProfileEmailOTP);

module.exports = router;
