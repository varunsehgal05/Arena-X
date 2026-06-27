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
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Invalid token payload' });
    }

    // 1. Fetch user from PostgreSQL (Source of Truth for Auth/Bans)
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
    const pgUser = rows[0];

    if (!pgUser) {
      return res.status(401).json({ success: false, message: 'User not found in PostgreSQL' });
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
      if (mongoUser.role !== pgRoleLower) {
        mongoUser.role = pgRoleLower;
        needSave = true;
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
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `Role '${req.user.role}' is not authorized for this action` });
  }
  next();
};
