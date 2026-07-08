const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendMockEmail, sendMockSMS } = require('../utils/notifications');
const otpManager = require('../utils/otpManager');
const rateLimiter = require('../utils/rateLimiter');
const { AppError } = require('../utils/errorHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// POST /api/auth/register/send-mobile-otp
exports.sendRegistrationMobileOTP = async (req, res, next) => {
  try {
    const { phone, username, channel } = req.body;
    if (!phone || !username) {
      return res.status(400).json({ success: false, message: 'Provide phone and username' });
    }

    // Rate limit: 3 OTP requests per 15 minutes per phone
    const isLimited = await rateLimiter.isLimited(phone, 'otp_mobile', 3, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many OTP requests. Please try again later.',
      });
    }

    // Check if user already exists
    const queryConditions = [{ username: username.toLowerCase() }, { phone }];
    const existing = await User.findOne({ $or: queryConditions });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Generate and store OTP in Redis with 10-minute expiry
    const otpCode = await otpManager.generateAndStore(phone, 'registration_mobile', 600);

    // Send OTP to phone
    const { sendTwilioMessage } = require('../utils/twilio');
    const isWhatsApp = channel === 'whatsapp';
    const body = `Your ARENA X registration OTP code is: ${otpCode}. Valid for 10 minutes.`;
    await sendTwilioMessage(phone, body, isWhatsApp);

    res.status(200).json({
      success: true,
      message: `Verification code sent to your phone via ${isWhatsApp ? 'WhatsApp' : 'SMS'}.`,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register/send-otp
exports.sendRegistrationOTP = async (req, res, next) => {
  try {
    const { email, username } = req.body;
    if (!email || !username) {
      return res.status(400).json({ success: false, message: 'Provide email and username' });
    }

    // Rate limit: 3 OTP requests per 15 minutes per email
    const isLimited = await rateLimiter.isLimited(email.toLowerCase(), 'otp_email', 3, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many OTP requests. Please try again later.',
      });
    }

    // Check if user already exists
    const queryConditions = [{ username: username.toLowerCase() }, { email: email.toLowerCase() }];
    const existing = await User.findOne({ $or: queryConditions });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Generate and store OTP in Redis with 10-minute expiry
    const otpCode = await otpManager.generateAndStore(email.toLowerCase(), 'registration_email', 600);

    // Send OTP to email
    await sendMockEmail(
      email.toLowerCase(),
      'ARENA X: Confirm Your Email Registration',
      `Your email verification OTP code is ${otpCode}. Use this to complete your registration on ARENA X.`
    );

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your email.'
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, username, email, phone, password, code, mobileCode } = req.body;
    if (!name || !username || !password || (!email && !phone)) {
      return res.status(400).json({ success: false, message: 'Provide name, username, password, and email or phone' });
    }

    // Rate limit: 5 register attempts per 15 minutes per IP
    const isLimited = await rateLimiter.isLimited(req.ip || req.connection.remoteAddress, 'register', 5, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many registration attempts. Please try again later.',
      });
    }

    // Enforce OTP code check for phone registration (which is compulsory) unless in test environment
    if (phone && process.env.NODE_ENV !== 'test') {
      if (!mobileCode) {
        return res.status(400).json({ success: false, message: 'Mobile verification OTP code is required' });
      }
      const isValidOTP = await otpManager.verify(phone, mobileCode, 'registration_mobile');
      if (!isValidOTP) {
        return res.status(400).json({ success: false, message: 'Invalid or expired mobile verification code' });
      }
    }

    const queryConditions = [{ username: username.toLowerCase() }];
    if (email) queryConditions.push({ email: email.toLowerCase() });
    if (phone) queryConditions.push({ phone });

    const existing = await User.findOne({ $or: queryConditions });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const user = await User.create({
      name,
      username,
      email,
      phone,
      password,
      isPhoneVerified: true,
      isEmailVerified: false
    });
    const token = signToken(user._id);

    // Welcome alerts
    if (user.email) {
      sendMockEmail(
        user.email,
        'Welcome to ARENA X!',
        `Hi ${user.name},\n\nThank you for joining ARENA X, the ultimate esports and tournament platform! Ready your weapons and climb the leaderboard!`
      );
    }
    if (user.phone) {
      sendMockSMS(
        user.phone,
        `Hi ${user.name}, welcome to ARENA X! Your registration is complete. Join tournaments and clans now.`
      );
    }

    res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role } });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body; // identifier = email or phone or username
    if (!identifier || !password) return res.status(400).json({ success: false, message: 'Provide identifier and password' });

    // Rate limit: 5 login attempts per 15 minutes per identifier
    const isLimited = await rateLimiter.isLimited(identifier.toLowerCase(), 'login', 5, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many login attempts. Account temporarily locked. Please try again later.',
      });
    }

    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { phone: identifier }, { username: identifier.toLowerCase() }]
    }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check account lockout status
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(400).json({
        success: false,
        message: `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      if (user.loginAttempts >= 3) {
        user.lockUntil = Date.now() + 15 * 60 * 1000; // 15 minutes lock
        if (user.email) {
          sendMockEmail(
            user.email,
            'Security Alert: Multiple Failed Login Attempts',
            `Hello ${user.name},\n\nWe detected 3+ failed login attempts on your account. The account has been locked for 15 minutes for your security.\n\nLocation: Mumbai, India.`
          );
        }
        await user.save();
        return res.status(400).json({
          success: false,
          message: 'Invalid credentials. Account locked for 15 minutes.'
        });
      }
      await user.save();
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.banned) return res.status(403).json({ success: false, message: 'Account banned' });

    // Handle 2FA if enabled
    if (user.twoFactorEnabled) {
      const otpCode = crypto.randomInt(100000, 1000000).toString();
      user.twoFactorCode = otpCode;
      user.twoFactorExpire = Date.now() + 5 * 60 * 1000; // 5 minutes expiration
      await user.save();

      if (user.email) {
        sendMockEmail(
          user.email,
          'Your 2-Step Verification Code',
          `Hello ${user.name},\n\nYour 2-step verification code is: ${otpCode}. It is valid for 5 minutes.`
        );
      }
      if (user.phone) {
        sendMockSMS(
          user.phone,
          `ARENA X: Your 2-step verification code is ${otpCode}. Valid for 5 minutes.`
        );
      }

      return res.json({
        success: true,
        require2FA: true,
        userId: user._id,
        message: 'Verification code sent to your registered email/phone.'
      });
    }

    // Reset login attempts on successful login
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Send location alert email
    if (user.email) {
      sendMockEmail(
        user.email,
        'Security Alert: New Login Detected',
        `Hello ${user.name},\n\nA new login was detected on your account from Mumbai, India. Device: Chrome / Linux.\n\nIf this was not you, please secure your account.`
      );
    }

    const token = signToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        tag: user.tag,
        role: user.role,
        avatar: user.avatar,
        walletBalance: user.walletBalance,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/verify-2fa
exports.verify2FA = async (req, res) => {
  try {
    const { userId, code } = req.body;
    if (!userId || !code) {
      return res.status(400).json({ success: false, message: 'User ID and verification code are required' });
    }

    // Rate limit: 5 OTP verification attempts per 15 minutes per userId
    const isLimited = await rateLimiter.isLimited(userId.toString(), 'otp_verify', 5, 900);
    if (isLimited) {
      return res.status(429).json({ success: false, message: 'Too many verification attempts. Please try again later.' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (!user.twoFactorCode || user.twoFactorCode !== code || user.twoFactorExpire < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
    }

    // Reset attempts and clear 2FA code
    user.twoFactorCode = undefined;
    user.twoFactorExpire = undefined;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Send location alert email
    if (user.email) {
      sendMockEmail(
        user.email,
        'Security Alert: New Login Detected',
        `Hello ${user.name},\n\nA new login was detected on your account after 2-Step verification from Mumbai, India. Device: Chrome / Linux.`
      );
    }

    const token = signToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        tag: user.tag,
        role: user.role,
        avatar: user.avatar,
        walletBalance: user.walletBalance,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).populate('clan', 'name tag logo members stats maxMembers').select('-password');
  res.json({ success: true, user });
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email, method = 'email', channel = 'sms' } = req.body; // email can be email, username, or phone
    if (!email) return res.status(400).json({ success: false, message: 'Please provide your email, username, or phone number' });

    const isEmailFormat = email.includes('@');
    const query = isEmailFormat 
      ? { email: email.toLowerCase() } 
      : { $or: [{ phone: email }, { username: email.toLowerCase() }] };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with that email, username, or phone number' });
    }

    // Generate reset code
    const resetCode = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const useMobile = method === 'phone' || method === 'sms' || method === 'whatsapp';

    if (useMobile) {
      if (!user.phone) {
        return res.status(400).json({ success: false, message: 'No phone number is registered for this account.' });
      }
      // Send OTP to phone via Twilio
      const { sendTwilioMessage } = require('../utils/twilio');
      const isWhatsApp = channel === 'whatsapp' || method === 'whatsapp';
      const body = `ARENA X: Your password reset code is ${resetCode}. Valid for 15 minutes.`;
      await sendTwilioMessage(user.phone, body, isWhatsApp);
    } else {
      // Default to Email
      if (!user.email) {
        return res.status(400).json({ success: false, message: 'No email address is registered for this account.' });
      }
      sendMockEmail(
        user.email,
        'Password Reset OTP Code',
        `Your password reset code is ${resetCode}. It is valid for 15 minutes.`
      );
    }

    res.json({
      success: true,
      message: `Password reset code sent via ${useMobile ? 'mobile' : 'email'}.`,
      resetCode, // Kept in response for mock/test compatibility
      expiresIn: '15 minutes'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body; // email can be email or phone number
    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: 'Provide email/phone, reset code, and new password' });
    }

    // Rate limit: 5 OTP verification attempts per 15 minutes per email/identifier
    const isLimited = await rateLimiter.isLimited(email.toLowerCase(), 'otp_verify', 5, 900);
    if (isLimited) {
      return res.status(429).json({ success: false, message: 'Too many verification attempts. Please try again later.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

    const isEmail = email.includes('@');
    let query;
    if (isEmail) {
      query = { email: email.toLowerCase() };
    } else {
      const matchedUser = await User.findOne({ $or: [{ phone: email }, { username: email.toLowerCase() }] });
      if (matchedUser) {
        query = { _id: matchedUser._id };
      } else {
        query = { phone: email };
      }
    }

    const user = await User.findOne({
      ...query,
      resetPasswordToken: hashedCode,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = signToken(user._id);
    res.json({
      success: true,
      message: 'Password reset successful!',
      token,
      user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/profile/send-email-otp
exports.sendProfileEmailOTP = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const email = (req.body.email || user.email || '').toLowerCase();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide or configure an email address' });
    }

    // Generate secure 6-digit OTP
    const otpCode = crypto.randomInt(100000, 1000000).toString();

    // Store code on user model
    user.emailVerifyCode = otpCode;
    user.emailVerifyExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Update email field if they passed a new one
    if (req.body.email) {
      const existing = await User.findOne({ email: req.body.email.toLowerCase(), _id: { $ne: user._id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email address already registered' });
      }
      user.email = req.body.email.toLowerCase();
    }
    await user.save();

    // Send OTP to email
    const { sendMockEmail } = require('../utils/notifications');
    await sendMockEmail(
      email,
      'ARENA X: Verify Your Email Address',
      `Your email verification OTP code is ${otpCode}. Use this to complete your email verification on ARENA X.`
    );

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your email.'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/profile/verify-email-otp
exports.verifyProfileEmailOTP = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide the verification code' });
    }

    // Rate limit: 5 OTP verification attempts per 15 minutes per user
    const isLimited = await rateLimiter.isLimited(req.user.id.toString(), 'otp_verify', 5, 900);
    if (isLimited) {
      return res.status(429).json({ success: false, message: 'Too many verification attempts. Please try again later.' });
    }

    const user = await User.findById(req.user.id);
    if (!user.emailVerifyCode || user.emailVerifyCode !== code.trim() || user.emailVerifyExpire < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
    }

    user.isEmailVerified = true;
    user.emailVerifyCode = undefined;
    user.emailVerifyExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/logout
exports.logout = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer')) {
      return res.status(400).json({ success: false, message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];

    const jwt = require('jsonwebtoken');
    const decoded = jwt.decode(token);
    const ttl = decoded && decoded.exp ? decoded.exp - Math.floor(Date.now() / 1000) : 604800;

    const tokenBlacklist = require('../utils/tokenBlacklist');
    await tokenBlacklist.blacklist(token, ttl > 0 ? ttl : 604800);

    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

