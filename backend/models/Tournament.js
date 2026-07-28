const mongoose = require('mongoose');

const TournamentSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  game:        { type: String, default: 'CODM' },
  mode:        { type: String, required: true },         // 5v5 MP, BR Solo, 1v1, etc.
  region:      { type: String, default: 'IN' },
  map:         String,
  rules:       String,

  entryFee:   { type: Number, default: 0 },
  prizePool:  { type: Number, required: true },
  maxTeams:   { type: Number, required: true },

  status: {
    type: String,
    enum: ['draft', 'pending', 'open', 'live', 'completed', 'cancelled'],
    default: 'open',
  },

  startsAt:   { type: Date, required: true },
  endsAt:     Date,

  host:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subAdmins:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  teams: [{
    team:        { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' },
    lineupId:    { type: mongoose.Schema.Types.ObjectId },
    players:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    registeredAt: { type: Date, default: Date.now },
    paid:        { type: Boolean, default: false },
    result:      { type: String, enum: ['win', 'loss', 'pending', 'disqualified'], default: 'pending' },
  }],

  roomId:      String,
  roomPassword: String,
  roomSentAt:  Date,

  featured:   { type: Boolean, default: false },
  platformFee: { type: Number, default: 0 },
  hostShare:   { type: Number, default: 0 },

  tags: [String],

  results: {
    score: String,
    screenshot: String,
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    submittedAt: Date
  }
}, { timestamps: true });

TournamentSchema.virtual('registeredTeams').get(function() {
  return this.teams ? this.teams.length : 0;
});

TournamentSchema.set('toJSON', { virtuals: true });

// Database indexes for common queries
TournamentSchema.index({ status: 1, game: 1 });
TournamentSchema.index({ startsAt: 1 });
TournamentSchema.index({ host: 1 });

module.exports = mongoose.model('Tournament', TournamentSchema);
