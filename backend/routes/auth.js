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
  verifyProfileEmailOTP
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/register/send-otp', sendRegistrationOTP);
router.post('/register/send-email-otp', sendRegistrationOTP);
router.post('/register/send-mobile-otp', sendRegistrationMobileOTP);
router.post('/register/send-phone-otp', sendRegistrationMobileOTP);
router.post('/login', login);
router.post('/verify-2fa', verify2FA);
router.post('/logout', protect, logout);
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

// TEMPORARY DANGER SEEDING ROUTE (to be deleted immediately after hit)
router.post('/dangerously-reset-and-seed-db', async (req, res, next) => {
  try {
    const mongoose = require('mongoose');
    const User = require('../models/User');
    const Clan = require('../models/Clan');
    const Tournament = require('../models/Tournament');
    const { Scrim, Report, Leaderboard, Message } = require('../models/index');
    
    // Clear existing data
    await User.deleteMany({});
    await Clan.deleteMany({});
    await Tournament.deleteMany({});
    await Scrim.deleteMany({});
    await Report.deleteMany({});
    await Leaderboard.deleteMany({});
    await Message.deleteMany({});

    // Seed Users
    const u1Id = new mongoose.Types.ObjectId('60b7e0000000000000000001');
    const u2Id = new mongoose.Types.ObjectId('60b7e0000000000000000002');
    const u3Id = new mongoose.Types.ObjectId('60b7e0000000000000000003');

    const u1 = await User.create({
      _id: u1Id,
      name: 'Varun',
      username: 'VarunX',
      tag: '#A52F8D',
      email: 'varun@arenax.gg',
      password: 'password123',
      role: 'admin',
      level: 42,
      xp: 8750,
      xpNext: 10000,
      rank: 'Diamond',
      rankIcon: '💎',
      region: 'IN-South',
      playstyle: 'Aggressive',
      kd: 3.2,
      walletBalance: 2450,
      reputation: 92,
      acceptedChats: [u2Id],
      isEmailVerified: true,
      isPhoneVerified: true,
    });

    const u2 = await User.create({
      _id: u2Id,
      name: 'ZeroX',
      username: 'ZeroX',
      tag: '#B73K2P',
      email: 'zero@arenax.gg',
      password: 'password123',
      role: 'player',
      level: 55,
      xp: 12000,
      xpNext: 15000,
      rank: 'Legendary',
      rankIcon: '👑',
      region: 'IN-North',
      playstyle: 'Tactical',
      kd: 4.8,
      walletBalance: 5800,
      reputation: 98,
      acceptedChats: [u1Id],
      isEmailVerified: true,
      isPhoneVerified: true,
    });

    const u3 = await User.create({
      _id: u3Id,
      name: 'toxic_CODM',
      username: 'toxic_codm',
      tag: '#T10G2Y',
      email: 'toxic@arenax.gg',
      password: 'password123',
      role: 'player',
      level: 12,
      xp: 500,
      xpNext: 1000,
      rank: 'Gold',
      rankIcon: '🎖️',
      region: 'IN-West',
      playstyle: 'Aggressive',
      kd: 1.1,
      walletBalance: 0,
      reputation: 45,
      isEmailVerified: true,
      isPhoneVerified: true,
    });

    res.json({
      success: true,
      message: "Database cleaned and seeded with exactly 2 players and 1 admin user.",
      users: [
        { username: 'VarunX', email: 'varun@arenax.gg', password: 'password123', role: 'admin' },
        { username: 'ZeroX', email: 'zero@arenax.gg', password: 'password123', role: 'player' },
        { username: 'toxic_codm', email: 'toxic@arenax.gg', password: 'password123', role: 'player' }
      ]
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
