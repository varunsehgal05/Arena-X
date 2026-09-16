// models/User.js
// Core account model: authentication + role for admin/sub-admin/owner access control.

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
    tag: {
      type: String,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // excluded from queries by default; use .select('+password') when you need it
    },
    role: {
      type: String,
      enum: ['user', 'sub-admin', 'sub_admin', 'admin', 'owner'],
      default: 'user',
    },
    isInternalAccount: {
      type: Boolean,
      default: false,
    },
    avatar: { type: String, default: '' },
    bio: { type: String, default: '' },
    region: { type: String, default: '' },
    playstyle: { type: String, default: '' },
    status: { type: String, default: 'online' },
    socials: { type: mongoose.Schema.Types.Mixed, default: {} },
    twoFactorEnabled: { type: Boolean, default: false },
    pushToken: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    lastUsernameChange: { type: Date, default: null },
    clan: { type: mongoose.Schema.Types.ObjectId, ref: 'Clan', default: null },
    tokenVersion: { type: Number, default: 0 },
    acceptedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    ignoredChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    stats: {
      wins: { type: Number, default: 0 },
      matchesPlayed: { type: Number, default: 0 },
      mmr: { type: Number, default: 1000 },
      cancelledTournaments: { type: Number, default: 0 },
      hostedTournaments: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

