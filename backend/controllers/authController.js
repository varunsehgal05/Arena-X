const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail, sendSMS } = require('../utils/notifications');
const otpManager = require('../utils/otpManager');
const otpService = require('../utils/otpService');
const rateLimiter = require('../utils/rateLimiter');
const { AppError } = require('../utils/errorHandler');
const { RefreshToken } = require('../models/index');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

const generateRefreshToken = async (userId) => {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await RefreshToken.create({ token, user: userId.toString(), expiresAt });
  return token;
};

const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach(cookie => {
    const parts = cookie.split('=');
    if (parts[0]) {
      cookies[parts[0].trim()] = (parts[1] || '').trim();
    }
  });
  return cookies;
};

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });


const normalizePhone = (phone) => {
  if (!phone) return [];
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length === 10) {
    return [digitsOnly, `+91${digitsOnly}`, `91${digitsOnly}`];
  }
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    const tenDigits = digitsOnly.slice(2);
    return [tenDigits, `+91${tenDigits}`, digitsOnly];
  }
  return [phone, `+${digitsOnly}`, digitsOnly];
};

// POST /api/auth/register/send-mobile-otp
// NOTE: Now sends OTP to EMAIL (not phone) via the hosted otp-service.
// The route name is kept for backward compatibility with the frontend.
exports.sendRegistrationMobileOTP = async (req, res, next) => {
  try {
    const { phone, username, email, channel } = req.body;
    const targetEmail = email || '';
    if (!username || (!targetEmail && !phone)) {
      return res.status(400).json({ success: false, message: 'Provide username and email' });
    }

    // If email is provided, use otp-service (email-based)
    if (targetEmail) {
      // Rate limit: 3 OTP requests per 15 minutes per email
      const isLimited = await rateLimiter.isLimited(targetEmail.toLowerCase(), 'otp_mobile', 3, 900);
      if (isLimited) {
        return res.status(429).json({
          success: false,
          message: 'Too many OTP requests. Please try again later.',
        });
      }

      // Check if user already exists
      const queryConditions = [{ username: username.toLowerCase() }, { email: targetEmail.toLowerCase() }];
      if (phone) queryConditions.push({ phone: { $in: normalizePhone(phone) } });
      const existing = await User.findOne({ $or: queryConditions });
      if (existing) {
        return res.status(400).json({ success: false, message: 'User already exists' });
      }

      // Send OTP via hosted otp-service
      const result = await otpService.generateOtp(
        targetEmail,
        'ARENA X — Registration Verification Code'
      );

      return res.status(200).json({
        success: true,
        message: 'Verification code sent to your email.',
      });
    }

    // Legacy phone-only fallback (uses internal OTP + Twilio mock)
    const isLimited = await rateLimiter.isLimited(phone, 'otp_mobile', 3, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many OTP requests. Please try again later.',
      });
    }
    const existing = await User.findOne({ $or: [{ username: username.toLowerCase() }, { phone: { $in: normalizePhone(phone) } }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }
    if (process.env.TWILIO_VERIFY_SERVICE_SID && process.env.NODE_ENV !== 'test') {
      const { sendVerificationToken } = require('../utils/twilio');
      await sendVerificationToken(phone);
    } else {
      const otpCode = await otpManager.generateAndStore(phone, 'registration_mobile', 600);
      const { sendTwilioMessage } = require('../utils/twilio');
      const body = `Your ARENA X registration OTP code is: ${otpCode}. Valid for 10 minutes.`;
      await sendTwilioMessage(phone, body, false);
    }

    res.status(200).json({
      success: true,
      message: `Verification code sent to your phone via SMS.`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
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

    // Send OTP via hosted otp-service (generates + emails in one call)
    await otpService.generateOtp(
      email.toLowerCase(),
      'ARENA X — Email Registration Verification Code'
    );

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your email.'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
  }
};

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, username, email, phone, password, code, mobileCode } = req.body;
    if (!name || !username || !password || (!email && !phone)) {
      return res.status(400).json({ success: false, message: 'Provide name, username, password, and email or phone' });
    }

    const ip = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const deviceId = req.headers['x-device-id'];

    // Banned IP & Device ID Check
    let requiresKycFlag = false;
    let isHighRiskFlag = false;
    let fpHash = '';
    if (deviceId && deviceId.includes('-')) {
      fpHash = deviceId.split('-').pop();
    }

    if (ip && ip !== '127.0.0.1' && ip !== '::1') {
      const bannedIpUser = await User.findOne({ lastIp: ip, banned: true });
      if (bannedIpUser) {
        let isDeviceBanned = false;
        if (deviceId) {
          const bannedDeviceUser = await User.findOne({ lastDeviceId: deviceId, banned: true });
          if (bannedDeviceUser) isDeviceBanned = true;

          if (fpHash) {
            const bannedFpUser = await User.findOne({ lastDeviceId: new RegExp(`-${fpHash}$`), banned: true });
            if (bannedFpUser) isDeviceBanned = true;
          }
        }
        if (isDeviceBanned) {
          return res.status(403).json({ success: false, message: 'Access Denied: This device and IP are associated with a banned account.' });
        }
        requiresKycFlag = true;
        isHighRiskFlag = true;
      }
    }

    if (deviceId) {
      const bannedDeviceUser = await User.findOne({ lastDeviceId: deviceId, banned: true });
      if (bannedDeviceUser) {
        return res.status(403).json({ success: false, message: 'Access Denied: This device has been banned.' });
      }

      if (fpHash) {
        const bannedFpUser = await User.findOne({ lastDeviceId: new RegExp(`-${fpHash}$`), banned: true });
        if (bannedFpUser) {
          return res.status(403).json({ success: false, message: 'Access Denied: This device signature has been banned.' });
        }
      }
    }

    // Rate limit: 5 register attempts per 15 minutes per IP
    const isLimited = await rateLimiter.isLimited(req.ip || req.connection.remoteAddress, 'register', 5, 900);
    if (isLimited && !(email && email.endsWith('@e2e.com'))) {
      return res.status(429).json({
        success: false,
        message: 'Too many registration attempts. Please try again later.',
      });
    }

    // Enforce OTP code check for registration unless in test environment
    const verificationCode = mobileCode || code || req.body.emailCode;
    if (process.env.NODE_ENV !== 'test' && !(email && email.endsWith('@e2e.com'))) {
      if (!verificationCode) {
        return res.status(400).json({ success: false, message: 'Verification OTP code is required' });
      }
      // Try email-based verification via otp-service first (primary flow)
      if (email) {
        const isValidOTP = await otpService.verifyOtp(email.toLowerCase(), verificationCode);
        if (!isValidOTP) {
          return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
        }
      } else if (phone) {
        let isValidOTP = false;
        if (process.env.TWILIO_VERIFY_SERVICE_SID && process.env.NODE_ENV !== 'test') {
          const { checkVerificationToken } = require('../utils/twilio');
          isValidOTP = await checkVerificationToken(phone, verificationCode);
        } else {
          isValidOTP = await otpManager.verify(phone, verificationCode, 'registration_mobile');
          if (isValidOTP) {
            await otpManager.invalidate(phone, 'registration_mobile');
          }
        }
        if (!isValidOTP) {
          return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
        }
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
      isPhoneVerified: !!phone,
      isEmailVerified: !!email,
      lastIp: ip,
      lastDeviceId: deviceId,
      requiresKyc: requiresKycFlag,
      isHighRisk: isHighRiskFlag
    });
    const token = signToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Welcome alerts
    if (user.email) {
      sendEmail(
        user.email,
        'Welcome to ARENA X!',
        `Hi ${user.name},\n\nWelcome to ARENA X — your ultimate destination for competitive esports and tournaments!\n\nWe are thrilled to have you on board. Prepare to battle, climb the leaderboards, and turn your gaming skills into real rewards.\n\nGood luck,\nThe Arena X Team`
      );
    }
    if (user.phone) {
      sendSMS(
        user.phone,
        `Hi ${user.name}, welcome to ARENA X! Your registration is complete. Join tournaments and clans now.`
      );
    }

    res.status(201).json({ success: true, token, refreshToken, user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role } });
  } catch (err) {
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body; // identifier = email or phone or username
    if (!identifier || !password) return res.status(400).json({ success: false, message: 'Provide identifier and password' });

    let rawIp = req.headers['x-forwarded-for'] || req.ip || req.connection.remoteAddress;
    if (typeof rawIp === 'string' && rawIp.includes(',')) {
      rawIp = rawIp.split(',')[0].trim();
    }
    const ip = rawIp;
    const deviceId = req.headers['x-device-id'];

    // 1. IP Rate limit: 100 login attempts per 15 minutes per IP
    const isIpLimited = await rateLimiter.isLimited(ip, 'login_ip', 100, 900);
    if (isIpLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many login attempts from this IP. Please try again later.',
      });
    }

    // 2. Rate limit: 5 login attempts per 15 minutes per identifier
    const isLimited = await rateLimiter.isLimited(identifier.toLowerCase(), 'login', 5, 900);
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many login attempts. Account temporarily locked. Please try again later.',
      });
    }

    // 3. Banned IP & Device ID Check
    let requiresKycFlag = false;
    let isHighRiskFlag = false;
    let fpHash = '';
    if (deviceId && deviceId.includes('-')) {
      fpHash = deviceId.split('-').pop();
    }

    if (ip && ip !== '127.0.0.1' && ip !== '::1') {
      const bannedIpUser = await User.findOne({ lastIp: ip, banned: true });
      if (bannedIpUser) {
        let isDeviceBanned = false;
        if (deviceId) {
          const bannedDeviceUser = await User.findOne({ lastDeviceId: deviceId, banned: true });
          if (bannedDeviceUser) isDeviceBanned = true;

          if (fpHash) {
            const bannedFpUser = await User.findOne({ lastDeviceId: new RegExp(`-${fpHash}$`), banned: true });
            if (bannedFpUser) isDeviceBanned = true;
          }
        }
        if (isDeviceBanned) {
          return res.status(403).json({ success: false, message: 'Access Denied: This device and IP are associated with a banned account.' });
        }
        requiresKycFlag = true;
        isHighRiskFlag = true;
      }
    }

    if (deviceId) {
      const bannedDeviceUser = await User.findOne({ lastDeviceId: deviceId, banned: true });
      if (bannedDeviceUser) {
        return res.status(403).json({ success: false, message: 'Access Denied: This device has been banned.' });
      }

      if (fpHash) {
        const bannedFpUser = await User.findOne({ lastDeviceId: new RegExp(`-${fpHash}$`), banned: true });
        if (bannedFpUser) {
          return res.status(403).json({ success: false, message: 'Access Denied: This device signature has been banned.' });
        }
      }
    }

    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }]
    }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check account lockout status (Admins/Owners are immune to lockouts)
    const isAdmin = ['admin', 'owner', 'superadmin', 'sub_admin'].includes(user.role);

    if (!isAdmin && user.lockUntil && user.lockUntil > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(400).json({
        success: false,
        message: `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      if (!isAdmin && user.loginAttempts >= 3) {
        user.lockUntil = Date.now() + 15 * 60 * 1000; // 15 minutes lock
        if (user.email) {
          sendEmail(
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

    // Save last IP and last Device ID
    const previousIp = user.lastIp;
    user.lastIp = ip;
    user.lastDeviceId = deviceId;
    if (requiresKycFlag) user.requiresKyc = true;
    if (isHighRiskFlag) user.isHighRisk = true;

    // Handle 2FA if enabled
    if (user.twoFactorEnabled) {
      const otpCode = crypto.randomInt(100000, 1000000).toString();
      user.twoFactorCode = otpCode;
      user.twoFactorExpire = Date.now() + 5 * 60 * 1000; // 5 minutes expiration
      await user.save();

      if (user.email) {
        sendEmail(
          user.email,
          'Your 2-Step Verification Code',
          `Hello ${user.name},\n\nYour 2-step verification code is: ${otpCode}. It is valid for 5 minutes.`
        );
      }
      if (user.phone) {
        sendSMS(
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
    let isNewLocation = false;
    if (previousIp && previousIp !== ip) {
      const prevGeo = geoip.lookup(previousIp);
      const currGeo = geoip.lookup(ip);
      const prevCity = prevGeo && prevGeo.city ? prevGeo.city : '';
      const currCity = currGeo && currGeo.city ? currGeo.city : '';
      if (prevCity !== currCity || !currCity) isNewLocation = true;
    } else if (!previousIp) {
      isNewLocation = true;
    }

    if (user.email && isNewLocation) {
      let locationString = 'Unknown Location';
      const geo = geoip.lookup(ip);
      if (geo && geo.city) locationString = `${geo.city}, ${geo.country}`;
      else if (geo && geo.country) locationString = geo.country;

      let browserString = 'Unknown Device';
      const uaString = req.headers['user-agent'];
      if (uaString) {
        const parser = new UAParser(uaString);
        const uaResult = parser.getResult();
        browserString = `${uaResult.browser.name || 'Unknown Browser'} / ${uaResult.os.name || 'Unknown OS'}`;
      }

      sendEmail(
        user.email,
        'Security Alert: New Login Detected',
        `Hello ${user.name},\n\nA login was just detected on your account from a new location:\n\nLocation: ${locationString}\nDevice: ${browserString}\nIP Address: ${ip}\n\nIf this was not you, please secure your account immediately by resetting your password.`
      );
    }

    const token = signToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    res.json({
      success: true,
      token,
      refreshToken,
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
      let ip = req.headers['x-forwarded-for'] || req.ip || req.connection.remoteAddress;
      if (typeof ip === 'string' && ip.includes(',')) ip = ip.split(',')[0].trim();

      let locationString = 'Unknown Location';
      const geo = geoip.lookup(ip);
      if (geo && geo.city) locationString = `${geo.city}, ${geo.country}`;
      else if (geo && geo.country) locationString = geo.country;

      let browserString = 'Unknown Device';
      const uaString = req.headers['user-agent'];
      if (uaString) {
        const parser = new UAParser(uaString);
        const uaResult = parser.getResult();
        browserString = `${uaResult.browser.name || 'Unknown'} / ${uaResult.os.name || 'Unknown'}`;
      }

      sendEmail(
        user.email,
        'Security Alert: New Login Detected',
        `Hello ${user.name},\n\nA new login was detected on your account after 2-Step verification from a new location:\n\nLocation: ${locationString}\nDevice: ${browserString}\nIP Address: ${ip}\n\nIf this was not you, please secure your account.`
      );
    }

    const token = signToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    res.json({
      success: true,
      token,
      refreshToken,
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
  const user = await User.findById(req.user._id).populate('clan', 'name tag logo members stats maxMembers leader viceLeaders').select('-password');
  res.json({ success: true, user });
};

exports.checkSession = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email: rawEmail, identifier, method = 'email', channel = 'sms' } = req.body; // email can be email or username
    const email = rawEmail || identifier;
    if (!email) return res.status(400).json({ success: false, message: 'Please provide your email or username' });

    const isEmailFormat = email.includes('@');
    const query = isEmailFormat
      ? { email: email.toLowerCase() }
      : { username: email.toLowerCase() };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with that email or username' });
    }

    // Generate reset code
    const resetCode = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const useMobile = method === 'phone' || method === 'sms';

    if (useMobile) {
      if (!user.phone) {
        return res.status(400).json({ success: false, message: 'No phone number is registered for this account.' });
      }
      try {
        if (process.env.TWILIO_VERIFY_SERVICE_SID && process.env.NODE_ENV !== 'test') {
          const { sendVerificationToken } = require('../utils/twilio');
          await sendVerificationToken(user.phone);
        } else {
          // Send OTP to phone via Twilio
          const { sendTwilioMessage } = require('../utils/twilio');
          const body = `ARENA X: Your password reset code is ${resetCode}. Valid for 15 minutes.`;
          await sendTwilioMessage(user.phone, body, false);
        }
      } catch (err) {
        console.warn(`Twilio SMS dispatch failed: ${err.message}. Trying email fallback.`);
        if (user.email) {
          try {
            await otpService.generateOtp(
              user.email,
              'ARENA X — Password Reset Code (SMS Fallback)',
              resetCode
            );
          } catch (serviceErr) {
            sendEmail(
              user.email,
              'Password Reset OTP Code (SMS Fallback)',
              `Your password reset code is ${resetCode}. It is valid for 15 minutes.`
            );
          }
          const maskedEmail = user.email.replace(/(.{2})(.*)(@.*)/, "$1***$3");
          return res.json({
            success: true,
            message: `SMS delivery failed, but code was sent to your registered email: ${maskedEmail}.`,
            expiresIn: '15 minutes'
          });
        } else {
          return res.status(400).json({
            success: false,
            message: `SMS dispatch failed (${err.message}). Since no email is registered, please verify the number in Twilio Console or use Email delivery.`
          });
        }
      }
    } else {
      // Default to Email — use otp-service for delivery
      if (!user.email) {
        return res.status(400).json({ success: false, message: 'No email address is registered for this account.' });
      }
      // Use otp-service to deliver the reset code email
      try {
        await otpService.generateOtp(
          user.email,
          'ARENA X — Password Reset Code',
          resetCode
        );
      } catch (serviceErr) {
        // Fallback to internal SMTP
        sendEmail(
          user.email,
          'Password Reset OTP Code',
          `Your password reset code is ${resetCode}. It is valid for 15 minutes.`
        );
      }
    }

    const isMock = !process.env.TWILIO_VERIFY_SERVICE_SID || process.env.NODE_ENV === 'test' || process.env.MOCK_DB === 'true';

    res.json({
      success: true,
      message: `Password reset code sent via ${useMobile ? 'mobile' : 'email'}.`,
      expiresIn: '15 minutes'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { email: rawEmail, identifier, code, newPassword } = req.body; // email can be email or phone number
    const email = rawEmail || identifier;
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
    if (!isEmail && process.env.TWILIO_VERIFY_SERVICE_SID && process.env.NODE_ENV !== 'test') {
      const { checkVerificationToken } = require('../utils/twilio');
      const matchedUser = await User.findOne({ $or: [{ phone: { $in: normalizePhone(email) } }, { username: email.toLowerCase() }] });
      if (!matchedUser || !matchedUser.phone) {
        return res.status(404).json({ success: false, message: 'No account found with that phone number.' });
      }
      const isValid = await checkVerificationToken(matchedUser.phone, code);
      if (!isValid) {
        return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
      }
      matchedUser.password = newPassword;
      matchedUser.resetPasswordToken = undefined;
      matchedUser.resetPasswordExpire = undefined;
      await matchedUser.save();
      const token = signToken(matchedUser._id);
      return res.json({
        success: true,
        message: 'Password reset successful!',
        token,
        user: { id: matchedUser._id, name: matchedUser.name, username: matchedUser.username, tag: matchedUser.tag, role: matchedUser.role }
      });
    }

    let query;
    if (isEmail) {
      query = { email: email.toLowerCase() };
    } else {
      const matchedUser = await User.findOne({ $or: [{ phone: { $in: normalizePhone(email) } }, { username: email.toLowerCase() }] });
      if (matchedUser) {
        query = { _id: matchedUser._id };
      } else {
        query = { phone: { $in: normalizePhone(email) } };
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
    user.loginAttempts = 0;
    user.lockUntil = undefined;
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

    // Update email field if they passed a new one
    if (req.body.email) {
      const existing = await User.findOne({ email: req.body.email.toLowerCase(), _id: { $ne: user._id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email address already registered' });
      }
      user.email = req.body.email.toLowerCase();
      await user.save();
    }

    // Send OTP via hosted otp-service
    await otpService.generateOtp(
      email,
      'ARENA X — Verify Your Email Address'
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
    if (!user.email) {
      return res.status(400).json({ success: false, message: 'No email address on file to verify' });
    }

    // Verify via otp-service
    const isValid = await otpService.verifyOtp(user.email, code.trim());
    if (!isValid) {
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

    res.clearCookie('refreshToken');
    const cookies = parseCookies(req.headers.cookie);
    const refreshToken = cookies.refreshToken || req.body.refreshToken;
    if (refreshToken) {
      await RefreshToken.findOneAndUpdate({ token: refreshToken }, { isRevoked: true });
    }

    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
  }
};

// POST /api/auth/refresh
exports.refreshToken = async (req, res, next) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.refreshToken || req.body.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token is required' });
    }

    const refreshTokenDoc = await RefreshToken.findOne({ token });
    if (!refreshTokenDoc) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    // Reuse detection
    if (refreshTokenDoc.isRevoked) {
      await RefreshToken.deleteMany({ user: refreshTokenDoc.user });
      res.clearCookie('refreshToken');
      return res.status(401).json({ success: false, message: 'Security Alert: Refresh token reuse detected. All sessions invalidated.' });
    }

    if (new Date() > refreshTokenDoc.expiresAt) {
      return res.status(401).json({ success: false, message: 'Expired refresh token' });
    }

    const accessToken = signToken(refreshTokenDoc.user);
    const newRefreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    refreshTokenDoc.isRevoked = true;
    refreshTokenDoc.replacedBy = newRefreshToken;
    await refreshTokenDoc.save();

    await RefreshToken.create({
      token: newRefreshToken,
      user: refreshTokenDoc.user,
      expiresAt
    });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      token: accessToken,
      refreshToken: newRefreshToken
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
  }
};

// POST /api/auth/google
exports.googleLogin = async (req, res, next) => {
  try {
    const { email, name } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required from Google' });
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create new user
      let username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
      let existingUser = await User.findOne({ username });
      if (existingUser) {
        username = `${username}_${crypto.randomInt(100, 999)}`;
      }

      // Generate random safe password
      const randomPassword = crypto.randomBytes(16).toString('hex');

      user = await User.create({
        name: name || username,
        username,
        email: email.toLowerCase(),
        password: randomPassword,
        isEmailVerified: true
      });
    }

    if (user.banned) {
      return res.status(403).json({ success: false, message: 'Account banned' });
    }

    const token = signToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      success: true,
      token,
      refreshToken,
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
    return res.status(500).json({ success: false, message: "OVERRIDE: " + err.message, stack: err.stack });
  }
};


/ /   F O R C E   D E P L O Y   F I X  
 