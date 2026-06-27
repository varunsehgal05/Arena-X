const mongoose = require('mongoose');

const ClanSchema = new mongoose.Schema({
  name:       { type: String, required: true, unique: true },
  tag:        { type: String, required: true, unique: true, maxlength: 6 },
  logo:       String,
  description: String,
  region:     { type: String, default: 'IN' },

  leader:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  members:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  maxMembers: { type: Number, default: 100 },
  lineups: [{
    name: { type: String, required: true },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  viceLeaders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  status:     { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  verified:   { type: Boolean, default: false },
  verifiedAt: Date,
  recruiting: { type: Boolean, default: true },

  requirements: {
    minKD:   { type: Number, default: 0 },
    minRank: { type: String, default: 'Any' },
  },

  stats: {
    wins:   { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
  },

  achievements: [String],
  banned:       { type: Boolean, default: false },

}, { timestamps: true });

module.exports = mongoose.model('Clan', ClanSchema);
