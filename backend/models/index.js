const mongoose = require('mongoose');

const WalletTransactionSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:        { type: String, enum: ['credit', 'debit'], required: true },
  amount:      { type: Number, required: true },
  description: { type: String, required: true },
  reference:   String,           // tournament ID, scrim ID etc
  status:      { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
}, { timestamps: true });

const ScrimSchema = new mongoose.Schema({
  teamA:      { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' },
  teamB:      { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' },
  mode:       String,
  region:     { type: String, default: 'IN' },
  scheduledAt: Date,
  game:       { type: String, default: 'codm' },
  avgKD:      Number,
  members:    Number,
  note:       String,
  contact:    String,
  status:     { type: String, enum: ['pending', 'accepted', 'live', 'completed', 'cancelled'], default: 'pending' },
  result: {
    winner:   { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' },
    scoreA:   Number,
    scoreB:   Number,
    screenshotA: String,
    screenshotB: String,
    verified: { type: Boolean, default: false },
  },
  eloChange:  Number,
}, { timestamps: true });

const ReportSchema = new mongoose.Schema({
  reporter:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reported:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type:         { type: String, enum: ['cheating', 'toxic', 'fake_result', 'scam', 'impersonation', 'other'], required: true },
  description:  String,
  tournamentRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' },
  status:       { type: String, enum: ['pending', 'reviewing', 'resolved', 'dismissed'], default: 'pending' },
  resolvedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolution:   String,
}, { timestamps: true });

const LeaderboardSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month:   { type: String, required: true },           // "2026-06"
  points:  { type: Number, default: 0 },
  wins:    { type: Number, default: 0 },
  losses:  { type: Number, default: 0 },
  elo:     { type: Number, default: 1000 },
  gamesVsOpponent: [{                                  // anti-farming
    opponent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    count:    Number,
    weekCount: Number,
  }],
}, { timestamps: true });

const MessageSchema = new mongoose.Schema({
  sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // for DMs
  clan:      { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' }, // for clan chats
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' }, // for community chats
  channel:   { type: String, enum: ['global', 'clan', 'dm', 'group', 'tournament', 'community'], default: 'dm' },
  content:   { type: String, required: true },
  read:      { type: Boolean, default: false },
  game:      { type: String, default: 'codm' },

  // Group DM attributes
  isGroup:         { type: Boolean, default: false },
  groupName:       String,
  groupInviteLink: String,
  members:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  // Tournament attribute
  tournament:      { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' },
  group:           { type: mongoose.Schema.Types.ObjectId, ref: 'GroupChat' }
}, { timestamps: true });

const VideoPostSchema = new mongoose.Schema({
  author:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:    { type: String, required: true },
  videoUrl: { type: String, required: true }, // Data URL or URL
  caption:  { type: String, default: '' },
  likes:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  shares:   { type: Number, default: 0 },
  comments: [{
    author:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text:      { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  reports: [{
    reporter:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason:    { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });


const RecruitmentPostSchema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  game:         { type: String, required: true },
  role:         { type: String, required: true },
  rank:         String,
  kd:           Number,
  availability: String,
  bio:          String,
  active:       { type: Boolean, default: true },
}, { timestamps: true });

const PaymentRequestSchema = new mongoose.Schema({
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:           { type: String, enum: ['deposit', 'withdraw'], required: true },
  amount:         { type: Number, required: true, min: 1 },
  status:         { type: String, enum: ['pending', 'in_review', 'approved', 'rejected'], default: 'pending' },
  // Deposit fields
  upiId:          String,
  screenshot:     String,
  // Withdraw fields
  bankName:       String,
  accountNumber:  String,
  ifscCode:       String,
  accountHolder:  String,
  upiWithdrawId:  String,
  // Admin fields
  reviewedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt:     Date,
  adminNote:      String,
}, { timestamps: true });

const CommentaryBookingSchema = new mongoose.Schema({
  tournament:  { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
  creator:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  host:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status:      { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  bookingFee:  { type: Number, default: 0 },
  notes:       String,
}, { timestamps: true });

const ChatViolationSchema = new mongoose.Schema({
  user:               { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  messageContent:     { type: String, required: true },
  type:               { type: String, enum: ['profanity', '18+_keyword', '18+_image'], required: true },
  warningNumber:      { type: Number, required: true },
  isBannedAtThisStep: { type: Boolean, default: false }
}, { timestamps: true });

const BanAppealSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason:     { type: String, required: true },
  status:     { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  adminNotes: String,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const TransactionAuditSchema = new mongoose.Schema({
  idempotencyKey: { type: String, required: true, unique: true, index: true },
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:         { type: Number, required: true },
  type:           { type: String, enum: ['credit', 'debit'], required: true },
  status:         { type: String, enum: ['processed', 'failed'], default: 'processed' }
}, { timestamps: true });

const KycRecordSchema = new mongoose.Schema({
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  panNumber:      { type: String, required: true, unique: true, uppercase: true, trim: true },
  fullName:       { type: String, required: true },
  verified:       { type: Boolean, default: false },
  tdsPaid:        { type: Number, default: 0 },
  netWinnings:    { type: Number, default: 0 }
}, { timestamps: true });

const AdminAuditLogSchema = new mongoose.Schema({
  admin:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action:         { type: String, required: true },
  targetType:     { type: String, required: true },
  targetId:       { type: String, required: true },
  details:        { type: String },
}, { timestamps: true });

const RefreshTokenSchema = new mongoose.Schema({
  token:          { type: String, required: true, unique: true, index: true },
  user:           { type: String, ref: 'User', required: true },
  expiresAt:      { type: Date, required: true },
  isRevoked:      { type: Boolean, default: false },
  replacedBy:     { type: String },
}, { timestamps: true });

// ─── Database Indexes ───────────────────────────────────────────────
// Message indexes for DM and clan chat queries
MessageSchema.index({ sender: 1, recipient: 1, channel: 1 });
MessageSchema.index({ clan: 1, channel: 1 });
MessageSchema.index({ createdAt: -1 });

// WalletTransaction index for user transaction history
WalletTransactionSchema.index({ user: 1, createdAt: -1 });

// Leaderboard index for monthly ranking queries
LeaderboardSchema.index({ month: 1, points: -1 });

module.exports = {
  WalletTransaction:  mongoose.model('WalletTransaction', WalletTransactionSchema),
  Scrim:              mongoose.model('Scrim', ScrimSchema),
  Report:             mongoose.model('Report', ReportSchema),
  Leaderboard:        mongoose.model('Leaderboard', LeaderboardSchema),
  Message:            mongoose.model('Message', MessageSchema),
  RecruitmentPost:    mongoose.model('RecruitmentPost', RecruitmentPostSchema),
  PaymentRequest:     mongoose.model('PaymentRequest', PaymentRequestSchema),
  VideoPost:          mongoose.model('VideoPost', VideoPostSchema),
  CommentaryBooking:  mongoose.model('CommentaryBooking', CommentaryBookingSchema),
  ChatViolation:      mongoose.model('ChatViolation', ChatViolationSchema),
  BanAppeal:          mongoose.model('BanAppeal', BanAppealSchema),
  TransactionAudit:   mongoose.model('TransactionAudit', TransactionAuditSchema),
  KycRecord:          mongoose.model('KycRecord', KycRecordSchema),
  AdminAuditLog:      mongoose.model('AdminAuditLog', AdminAuditLogSchema),
  RefreshToken:       mongoose.model('RefreshToken', RefreshTokenSchema),
  GroupChat:          require('./GroupChat'),
};

