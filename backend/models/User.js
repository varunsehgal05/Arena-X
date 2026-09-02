// models/User.js
// Core account model: authentication + role for admin/sub-admin/owner access control.

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // excluded from queries by default; use .select('+password') when you need it
    },
    role: {
      type: String,
      enum: ['user', 'sub-admin', 'admin', 'owner'],
      default: 'user',
    },
    avatar: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    clan: { type: mongoose.Schema.Types.ObjectId, ref: 'Clan', default: null },
    stats: {
      wins: { type: Number, default: 0 },
      matchesPlayed: { type: Number, default: 0 },
      mmr: { type: Number, default: 1000 },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
