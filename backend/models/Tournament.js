// models/Tournament.js
// Teams are stored in their own collection (see Team.js) and referenced here,
// rather than embedded — keeps this document small regardless of how many teams register.

const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    game: { type: String, default: 'CODM' },
    mode: { type: String, required: true }, // e.g. "5v5 MP", "BR Solo"
    region: { type: String, default: 'IN' },
    map: { type: String },
    rules: { type: String },
    entryFee: { type: Number, default: 0, min: 0 },
    prizePool: { type: Number, default: 0, min: 0 },
    maxTeams: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['upcoming', 'open', 'live', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subAdmins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    tags: [{ type: String }],
    featured: { type: Boolean, default: false },
    platformFee: { type: Number, default: 0 },
    hostShare: { type: Number, default: 0 },
    paymentUtr: { type: String },
    paymentScreenshot: { type: String },
    paymentStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    bannedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    teams: [{
      team: { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' },
      lineupId: { type: mongoose.Schema.Types.ObjectId },
      players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      paid: { type: Boolean, default: false }
    }]
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

tournamentSchema.virtual('registeredTeamsCount').get(function () {
  return this.teams ? this.teams.length : 0;
});

// Powers "live tournaments starting soon" and "filter by game/region" without a full scan
tournamentSchema.index({ startsAt: 1, status: 1 });
tournamentSchema.index({ game: 1, region: 1 });

module.exports = mongoose.model('Tournament', tournamentSchema);
