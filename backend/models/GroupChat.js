const mongoose = require('mongoose');

const GroupChatSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  inviteCode: {
    type: String,
    required: true,
    unique: true,
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isClanChat: { type: Boolean, default: false },
  clanId: { type: require('mongoose').Schema.Types.ObjectId, ref: 'Clan', required: function() { return this.isClanChat; } },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  activeCall: {
    id: String,
    type: { type: String, enum: ['voice', 'video'], default: 'voice' },
    participants: [{ type: String }],
    startedAt: Date
  },
}, { timestamps: true });

module.exports = mongoose.model('GroupChat', GroupChatSchema);
