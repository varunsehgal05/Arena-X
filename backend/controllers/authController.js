const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, username, email, phone, password } = req.body;
    if (!name || !username || !password || (!email && !phone)) {
      return res.status(400).json({ success: false, message: 'Provide name, username, password, and email or phone' });
    }
    const existing = await User.findOne({ $or: [{ email }, { username }, { phone }] });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists' });

    const user = await User.create({ name, username, email, phone, password });
    const token = signToken(user._id);
    res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;    // identifier = email or phone
    if (!identifier || !password) return res.status(400).json({ success: false, message: 'Provide identifier and password' });

    const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier }, { username: identifier }] }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (user.banned) return res.status(403).json({ success: false, message: 'Account banned' });

    const token = signToken(user._id);
    res.json({ success: true, token, user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role, avatar: user.avatar, walletBalance: user.walletBalance } });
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
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Please provide your email' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with that email' });
    }

    // Generate reset code
    const resetCode = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // In production, you would send this code via email.
    // For this platform, we return it directly so the user can see it.
    res.json({
      success: true,
      message: 'Password reset code generated. Use it to reset your password.',
      resetCode, // In production, remove this and send via email
      expiresIn: '15 minutes',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: 'Provide email, reset code, and new password' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    // Hash the provided code
    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetPasswordToken: hashedCode,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
    }

    // Set new password
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = signToken(user._id);
    res.json({
      success: true,
      message: 'Password reset successful!',
      token,
      user: { id: user._id, name: user.name, username: user.username, tag: user.tag, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

