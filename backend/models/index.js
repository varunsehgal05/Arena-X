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
  channel:   { type: String, enum: ['global', 'clan', 'dm'], default: 'dm' },
  content:   { type: String, required: true },
  read:      { type: Boolean, default: false },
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

module.exports = {
  WalletTransaction: mongoose.model('WalletTransaction', WalletTransactionSchema),
  Scrim:             mongoose.model('Scrim', ScrimSchema),
  Report:            mongoose.model('Report', ReportSchema),
  Leaderboard:       mongoose.model('Leaderboard', LeaderboardSchema),
  Message:           mongoose.model('Message', MessageSchema),
  RecruitmentPost:   mongoose.model('RecruitmentPost', RecruitmentPostSchema),
};

