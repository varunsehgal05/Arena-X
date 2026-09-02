// models/Clan.js

const mongoose = require('mongoose');

const clanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
    tag: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 6 },
    logo: { type: String, default: '' },
    description: { type: String, maxlength: 300, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['leader', 'co-leader', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    region: { type: String, default: 'IN' },
    rankPoints: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Powers the "top clans" leaderboard without a sort-time full scan
clanSchema.index({ rankPoints: -1 });

module.exports = mongoose.model('Clan', clanSchema);
