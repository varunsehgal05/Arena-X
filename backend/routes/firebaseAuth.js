const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const admin = require('firebase-admin');
const User = require('../models/User');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// Initialize Firebase Admin SDK
if (admin.apps.length === 0) {
  if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PROJECT_ID) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        })
      });
      console.log('✅ Firebase Admin SDK initialized successfully.');
    } catch (err) {
      console.error('❌ Failed to initialize Firebase Admin SDK:', err.message);
    }
  } else {
    console.warn('⚠️ Firebase Admin environment variables missing. Falling back to Mock verification mode.');
  }
}

// @desc    Authenticate mobile user via Firebase ID Token
// @route   POST /api/auth/firebase-login
// @access  Public
router.post('/firebase-login', async (req, res, next) => {
  try {
    const { firebaseToken, username, email, name } = req.body;

    if (!firebaseToken) {
      return res.status(400).json({ success: false, message: 'firebaseToken is required' });
    }

    let phoneNumber = null;

    // Verify token using Admin SDK if initialized, else fallback to mock tokens for development
    if (admin.apps.length > 0) {
      try {
        const decodedToken = await admin.auth().verifyIdToken(firebaseToken);
        phoneNumber = decodedToken.phone_number;
      } catch (err) {
        console.error('Firebase ID token verification failed:', err.message);
        return res.status(401).json({ success: false, message: 'Invalid or expired Firebase ID token.' });
      }
    } else {
      // Mock mode: accept 'mock_token_<phone_number>'
      if (firebaseToken.startsWith('mock_token_')) {
        phoneNumber = firebaseToken.replace('mock_token_', '');
      } else {
        return res.status(401).json({
          success: false,
          message: 'Firebase credentials not configured. Only mock tokens (mock_token_+1234567890) are accepted in this environment.'
        });
      }
    }

    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: 'No phone number associated with this Firebase account.' });
    }

    // Lookup user in DB
    let user = await User.findOne({ phone: phoneNumber });

    if (!user) {
      // If user doesn't exist and didn't supply username, notify client to complete registration
      if (!username) {
        return res.status(200).json({
          success: true,
          isNewUser: true,
          phone: phoneNumber,
          message: 'Phone verified. Registration required to complete setup.'
        });
      }

      // Check if username is already taken
      const existingUsername = await User.findOne({ username: username.toLowerCase() });
      if (existingUsername) {
        return res.status(400).json({ success: false, message: 'Username is already taken.' });
      }

      // Check if email is already in use
      if (email) {
        const existingEmail = await User.findOne({ email: email.toLowerCase() });
        if (existingEmail) {
          return res.status(400).json({ success: false, message: 'Email is already in use.' });
        }
      }

      // Register new user
      const randomPassword = crypto.randomBytes(16).toString('hex');
      user = await User.create({
        name: name || username,
        username: username.toLowerCase(),
        email: email ? email.toLowerCase() : undefined,
        phone: phoneNumber,
        password: randomPassword,
        isPhoneVerified: true
      });
      console.log(`👤 Registered new user via Firebase Phone Auth: ${user.username}`);
    } else {
      // Auto verify phone status if not set
      if (!user.isPhoneVerified) {
        user.isPhoneVerified = true;
        await user.save();
      }
    }

    // Sign session token
    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        tag: user.tag,
        role: user.role
      }
    });

  } catch (err) {
    next(err);
  }
});

module.exports = router;
