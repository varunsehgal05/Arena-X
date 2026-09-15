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

async function syncClanChat(clanDoc) {
  if (!clanDoc) return;
  const mongoose = require('mongoose');
  const GroupChat = mongoose.model('GroupChat');

  const membersList = clanDoc.members ? clanDoc.members.map(m => m.user ? m.user.toString() : m.toString()) : [];
  const ownerId = clanDoc.owner ? clanDoc.owner.toString() : null;
  const allMembers = [ownerId, ...membersList].filter(Boolean);
  const uniqueParticipants = [...new Set(allMembers)];

  let chat = await GroupChat.findOne({ clanId: clanDoc._id, isClanChat: true });
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  if (!chat) {
    if (!ownerId) return;
    await GroupChat.create({
      name: `${clanDoc.name} Chat`,
      isClanChat: true,
      clanId: clanDoc._id,
      creator: ownerId,
      inviteCode,
      members: uniqueParticipants,
    });
  } else {
    chat.name = `${clanDoc.name} Chat`;
    chat.members = uniqueParticipants;
    await chat.save();
  }
}

clanSchema.post('save', async function (doc) {
  try {
    await syncClanChat(doc);
  } catch (error) {
    console.error(`[Clan Hook Error] Failed to sync chat for clan ${doc._id}:`, error);
  }
});

clanSchema.post('findOneAndUpdate', async function (doc) {
  try {
    await syncClanChat(doc);
  } catch (error) {
    console.error(`[Clan Hook Error] Failed to sync chat for clan ${doc?._id}:`, error);
  }
});

module.exports = mongoose.model('Clan', clanSchema);
