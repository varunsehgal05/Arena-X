const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  _id:        { type: String, default: () => new mongoose.Types.ObjectId().toString() }, // shared String CUID/UUID from PostgreSQL
  name:       { type: String, required: true, trim: true },
  username:   { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
  tag:        { type: String, unique: true, index: true },          // e.g. #A52F8D - auto-generated
  email:      { type: String, unique: true, sparse: true, lowercase: true, index: true },
  phone:      { type: String, unique: true, sparse: true, index: true },
  password:   { type: String, required: true, select: false },

  role: {
    type: String,
    enum: ['player', 'host', 'creator', 'clan_leader', 'sub_admin', 'admin', 'owner'],
    default: 'player',
  },

  avatar:     { type: String, default: '' },
  bio:        { type: String, maxlength: 300 },
  region:     { type: String, default: 'IN' },
  playstyle:  { type: String },
  status:     { type: String, enum: ['online', 'dnd', 'invisible'], default: 'online' },
  socials:    {
    youtube:   String,
    instagram: String,
    twitch:    String,
    twitter:   String,
    discord:   String,
  },

  codm: {
    uid:        String,
    rank:       String,
    level:      Number,
    kd:         Number,
    linked:     { type: Boolean, default: false },
    verifiedAt: Date,
  },

  clan:     { type: mongoose.Schema.Types.ObjectId, ref: 'Clan', default: null },
  clanLeaveCooldownUntil: Date,
  isCreator: { type: Boolean, default: false },

  // Progression
  level:      { type: Number, default: 1 },
  xp:         { type: Number, default: 0 },
  reputation: { type: Number, default: 50, min: 0, max: 100 },

  // Stats
  stats: {
    wins:        { type: Number, default: 0 },
    losses:      { type: Number, default: 0 },
    tournaments: { type: Number, default: 0 },
    earnings:    { type: Number, default: 0 },
  },

  conductRecord: {
    teamsLeft: { type: Number, default: 0 },
    teamsLeftHistory: [{
      name: String,
      leftAt: String,
      status: { type: String, enum: ['active', 'disbanded'], default: 'active' }
    }],
    bansReceived: { type: Number, default: 0 },
    reportsAgainst: { type: Number, default: 0 },
    tournamentsForfeited: { type: Number, default: 0 },
    warnings: { type: Number, default: 0 }
  },

  walletBalance: { type: Number, default: 0, min: [0, 'Wallet balance cannot be negative'] },
  bankDetails: {
    bankName:      String,
    accountNumber: String,
    ifscCode:      String,
    accountHolder: String,
    upiId:         String,
  },
  verified:      { type: Boolean, default: false },
  banned:        { type: Boolean, default: false },
  bannedReason:  String,
  lastIp:        String,
  lastDeviceId:  String,
  requiresKyc:   { type: Boolean, default: false },
  isHighRisk:    { type: Boolean, default: false },
  mutedUntil:    Date,

  // Security & 2-Step Verification
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorCode:    String,
  twoFactorExpire:  Date,
  loginAttempts:    { type: Number, default: 0 },
  lockUntil:        Date,
  pushToken:        String,

  // Creator Workflows
  creatorStatus: { type: String, enum: ['none', 'applied', 'approved', 'rejected'], default: 'none' },
  creatorPlatformInfo: {
    platformName: String,
    channelLink:  String,
    subscribers:  Number,
    description:  String
  },
  creatorMoneyApproved: { type: Boolean, default: false },

  // Profile Edit OTP Verification
  phoneVerifyCode:   String,
  phoneVerifyExpire: Date,
  emailVerifyCode:   String,
  emailVerifyExpire: Date,

  isEmailVerified:   { type: Boolean, default: false },
  isPhoneVerified:   { type: Boolean, default: false },

  pfpApprovalStatus: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'approved' },

  resetPasswordToken:  String,
  resetPasswordExpire: Date,

  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  achievements: [String],

  games: [{
    game: String,
    ign: String,
    uid: String,
    rank: String,
    level: Number,
    kd: Number,
    verified: { type: Boolean, default: false }
  }],

  blockedUsers:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  acceptedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  ignoredChats:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  callPrivacy:   { type: String, enum: ['everyone', 'followers', 'none'], default: 'everyone' },

}, { timestamps: true });

// Hash password before save & wallet safety clamp
UserSchema.pre('save', async function() {
  if (this.isModified('password') && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  // Auto-generate tag
  if (!this.tag) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    this.tag = '#' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }
  // Defense-in-depth: clamp wallet balance to 0 if somehow negative
  if (this.walletBalance < 0) {
    this.walletBalance = 0;
  }
});

UserSchema.methods.matchPassword = async function(entered) {
  return bcrypt.compare(entered, this.password);
};

// Generate password reset token (6-digit code)
UserSchema.methods.getResetPasswordToken = function() {
  // Generate a 6-digit numeric code
  const resetCode = crypto.randomInt(100000, 1000000).toString();

  // Hash it and store in DB
  this.resetPasswordToken = crypto.createHash('sha256').update(resetCode).digest('hex');
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes

  return resetCode; // Return the unhashed code for display
};

module.exports = mongoose.model('User', UserSchema);
