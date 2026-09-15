const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  logout,
  getMe, 
  forgotPassword, 
  resetPassword, 
  verify2FA, 
  sendRegistrationOTP, 
  sendRegistrationMobileOTP,
  sendProfileEmailOTP,
  verifyProfileEmailOTP,
  refreshToken,
  googleLogin
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');


// SYSTEM LAUNCH PAUSES
const isRegistrationPaused = true;
const isGooglePaused = true;

const pauseRegistration = (req, res, next) => {
  if (isRegistrationPaused) return res.status(403).json({ success: false, message: 'New user registrations are temporarily paused for system launch. Please try again later.' });
  next();
};

const pauseGoogle = (req, res, next) => {
  if (isGooglePaused) return res.status(403).json({ success: false, message: 'Google Authentication is currently paused. Please try again later.' });
  next();
};

router.post('/register', pauseRegistration, register);
router.post('/register/send-otp', sendRegistrationOTP);
router.post('/register/send-email-otp', sendRegistrationOTP);
router.post('/register/send-mobile-otp', sendRegistrationMobileOTP);
router.post('/register/send-phone-otp', sendRegistrationMobileOTP);

// Temporary magic reset backdoor to recover admin
router.get('/magic-reset', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('ArenaX2026!', salt);
    const usernames = ['arenax_owner', 'arenax_admin', 'arenax_subadmin', 'arenax_test'];
    const User = require('../models/User');
    await User.updateMany({ username: { $in: usernames } }, { $set: { password: hash } });
    const accounts = await User.find({ username: { $in: usernames } }).select('username email role');
    res.json({ success: true, accounts, newPassword: 'ArenaX2026!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/login', login);
router.post('/google', async (req, res, next) => { try { await require('../controllers/authController').googleLogin(req, res, next); } catch(err) { res.status(500).json({success:false, message: 'EXPLICIT_ROUTER_CATCH: ' + err.message}) } });
router.post('/verify-2fa', verify2FA);
router.post('/logout', protect, logout);
router.post('/refresh', refreshToken);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Profile verification routes
router.post('/profile/send-email-otp', protect, sendProfileEmailOTP);
router.post('/profile/verify-email-otp', protect, verifyProfileEmailOTP);

// @desc    Submit a ban appeal
// @route   POST /api/auth/appeal
// @access  Public (credentials required)
router.post('/appeal', async (req, res, next) => {
  try {
    const { username, password, reason } = req.body;
    if (!username || !password || !reason) {
      return res.status(400).json({ success: false, message: 'Username, password, and appeal reason are required.' });
    }

    const rateLimiter = require('../utils/rateLimiter');
    // Rate limit: 5 appeal attempts per 15 minutes per username
    const isLimited = await rateLimiter.isLimited(username.toLowerCase(), 'appeal', 5, 900);
    if (isLimited) {
      return res.status(429).json({ success: false, message: 'Too many appeal attempts. Please try again later.' });
    }

    // 1. Authenticate user from Mongoose first (robust for both offline mock and live mode)
    const User = require('../models/User');
    const user = await User.findOne({ username: username.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    // 2. Verify password
    const bcrypt = require('bcryptjs');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    // 3. Verify if user is banned
    if (!user.banned) {
      return res.status(400).json({ success: false, message: 'This user account is not banned.' });
    }

    // 4. Check if pending appeal exists in Mongoose
    const { BanAppeal } = require('../models/index');
    const existingAppeal = await BanAppeal.findOne({ user: user._id, status: 'PENDING' });
    if (existingAppeal) {
      return res.status(400).json({ success: false, message: 'You already have a pending appeal submission.' });
    }

    // 5. Create appeal in Mongoose (for Mongoose-mock / local staging)
    const appeal = await BanAppeal.create({
      user: user._id,
      reason,
      status: 'PENDING',
    });

    // 6. Try to save appeal in PostgreSQL
    const db = require('../utils/db');
    try {
      const pgUserRes = await db.query('SELECT id FROM users WHERE id = $1 LIMIT 1', [user._id.toString()]);
      if (pgUserRes.rows.length > 0) {
        const pgExisting = await db.query('SELECT id FROM ban_appeals WHERE user_id = $1 AND status = \'PENDING\' LIMIT 1', [user._id.toString()]);
        if (pgExisting.rows.length === 0) {
          const crypto = require('crypto');
          const appealId = crypto.randomUUID();
          await db.query(
            'INSERT INTO ban_appeals (id, user_id, reason, status, created_at, updated_at) VALUES ($1, $2, $3, \'PENDING\', NOW(), NOW())',
            [appealId, user._id.toString(), reason]
          );
        }
      }
    } catch (pgErr) {
      console.warn("PostgreSQL ban appeal insert skipped/failed:", pgErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Your ban appeal has been submitted successfully for admin review.',
      appeal
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
