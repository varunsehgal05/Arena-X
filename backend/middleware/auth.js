const jwt = require('jsonwebtoken');
const User = require('../models/User');
const db = require('../utils/db');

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

    // 1. Fetch user from PostgreSQL (Source of Truth for Auth/Bans)
    let pgUser;
    try {
      const { rows } = await db.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
      pgUser = rows[0];
    } catch (pgErr) {
      console.warn("PostgreSQL query failed. Falling back to MongoDB for auth state:", pgErr.message);
    }

    if (!pgUser) {
      // Fallback: Try to find user in MongoDB
      const mongoUser = await User.findById(userId);
      if (!mongoUser) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }
      pgUser = {
        id: mongoUser._id,
        name: mongoUser.name,
        username: mongoUser.username,
        tag: mongoUser.tag,
        email: mongoUser.email,
        phone: mongoUser.phone,
        password: mongoUser.password,
        role: mongoUser.role ? mongoUser.role.toUpperCase() : 'PLAYER',
        banned: mongoUser.banned || false,
        bannedReason: mongoUser.bannedReason || '',
        isEmailVerified: mongoUser.isEmailVerified || false,
        isPhoneVerified: mongoUser.isPhoneVerified || false,
      };
    }

    if (pgUser.banned) {
      return res.status(403).json({ success: false, message: 'Account banned' });
    }

    // 2. Fetch or Replicate User in MongoDB (Needed for MongoDB chats, clips, etc.)
    let mongoUser = await User.findOne({ _id: pgUser.id });
    if (!mongoUser) {
      // Replicate the user in MongoDB
      mongoUser = await User.create({
        _id: pgUser.id,
        name: pgUser.name,
        username: pgUser.username,
        tag: pgUser.tag,
        email: pgUser.email,
        phone: pgUser.phone,
        password: pgUser.password, // already hashed
        role: pgUser.role ? pgUser.role.toLowerCase() : 'player',
        avatar: pgUser.avatar || '',
        verified: pgUser.verified || false,
        banned: pgUser.banned || false,
        bannedReason: pgUser.bannedReason || '',
        isEmailVerified: pgUser.isEmailVerified || false,
        isPhoneVerified: pgUser.isPhoneVerified || false,
      });
    } else {
      // Sync ban status and role to MongoDB
      let needSave = false;
      const pgRoleLower = pgUser.role ? pgUser.role.toLowerCase() : 'player';
      const isAdminRole = (r) => ['admin', 'owner', 'sub_admin'].includes(r);
      if (mongoUser.role !== pgRoleLower) {
        // Only overwrite if granting/revoking admin privileges, or upgrading from player
        if (isAdminRole(pgRoleLower) || isAdminRole(mongoUser.role) || mongoUser.role === 'player') {
          mongoUser.role = pgRoleLower;
          needSave = true;
        }
      }
      if (mongoUser.banned !== pgUser.banned) {
        mongoUser.banned = pgUser.banned;
        mongoUser.bannedReason = pgUser.bannedReason;
        needSave = true;
      }
      if (needSave) {
        await mongoUser.save();
      }
    }

    req.user = mongoUser;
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

