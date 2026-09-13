const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });
  try {
    const tokenBlacklist = require('../utils/tokenBlacklist');
    const isBlacklisted = await tokenBlacklist.isBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({ success: false, message: 'Token is no longer valid' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Invalid token payload' });
    }

    // Fetch user from MongoDB (single source of truth)
    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.banned) {
      return res.status(403).json({ success: false, message: 'Account banned' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err);
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  const userRole = req.user.role ? req.user.role.toLowerCase() : '';
  const allowedRoles = roles.map(r => r.toLowerCase());

  if (!allowedRoles.includes(userRole)) {
    return res.status(403).json({ success: false, message: `Role '${req.user.role}' is not authorized for this action` });
  }
  next();
};

exports.requireVerification = (req, res, next) => {
  if (!req.user.isEmailVerified && !req.user.isInternalAccount) {
    return res.status(403).json({
      success: false,
      message: 'Account verification required. Please verify your email in your profile to perform this action.'
    });
  }
  next();
};

exports.optionalProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId;
    if (userId) {
      const mongoUser = await User.findById(userId);
      if (mongoUser && !mongoUser.banned) {
        req.user = mongoUser;
      }
    }
  } catch (err) { }
  next();
};

