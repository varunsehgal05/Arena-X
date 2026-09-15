const fs = require('fs');

// 1. Patch Conversation.js
let conv = fs.readFileSync('backend/models/Conversation.js', 'utf8');
if (!conv.includes('isClanChat:')) {
    conv = conv.replace(
        'isGroup: {',
        `isClanChat: { type: Boolean, default: false },\n    clanId: { type: require('mongoose').Schema.Types.ObjectId, ref: 'Clan', required: function() { return this.isClanChat; } },\n    isGroup: {`
    );
    fs.writeFileSync('backend/models/Conversation.js', conv);
}

// 2. Patch Clan.js
let clan = fs.readFileSync('backend/models/Clan.js', 'utf8');
if (!clan.includes('syncClanChat')) {
    const hooks = `

async function syncClanChat(clanDoc) {
  if (!clanDoc) return;
  const mongoose = require('mongoose');
  const Conversation = mongoose.model('Conversation');
  // Handle 'owner' instead of 'leader', and 'members.user' array format
  const membersList = clanDoc.members ? clanDoc.members.map(m => m.user ? m.user.toString() : m.toString()) : [];
  const ownerId = clanDoc.owner ? clanDoc.owner.toString() : null;
  const allMembers = [ownerId, ...membersList].filter(Boolean);
  const uniqueParticipants = [...new Set(allMembers)];

  let chat = await Conversation.findOne({ clanId: clanDoc._id, isClanChat: true });

  if (!chat) {
    await Conversation.create({
      name: \`\${clanDoc.name} Chat\`,
      type: 'group',
      isGroup: true,
      isClanChat: true,
      clanId: clanDoc._id,
      creator: ownerId,
      admins: ownerId ? [ownerId] : [],
      participants: uniqueParticipants,
    });
  } else {
    chat.name = \`\${clanDoc.name} Chat\`;
    chat.admins = ownerId ? [ownerId] : chat.admins;
    chat.participants = uniqueParticipants;
    await chat.save();
  }
}

clanSchema.post('save', async function (doc) {
  try {
    await syncClanChat(doc);
  } catch (error) {
    console.error(\`[Clan Hook Error] Failed to sync chat for clan \${doc._id}:\`, error);
  }
});

clanSchema.post('findOneAndUpdate', async function (doc) {
  try {
    await syncClanChat(doc);
  } catch (error) {
    console.error(\`[Clan Hook Error] Failed to sync chat for clan \${doc?._id}:\`, error);
  }
});

`;
    clan = clan.replace("module.exports = mongoose.model('Clan', clanSchema);", hooks + "module.exports = mongoose.model('Clan', clanSchema);");
    fs.writeFileSync('backend/models/Clan.js', clan);
}

// 3. Patch controllers to use { new: true }
let ctrl = fs.readFileSync('backend/routes/clans.js', 'utf8');
if (ctrl.includes('findOneAndUpdate')) {
    ctrl = ctrl.replace(/findOneAndUpdate\(([^)]+)\)/g, (match) => {
        if (!match.includes('new: true')) {
            return match.replace(/\)$/, ', { new: true })');
        }
        return match;
    });
    fs.writeFileSync('backend/routes/clans.js', ctrl);
}

// Same for communities or anywhere update happens if it affects users.
console.log('Hooked up Clan Chat Syncing perfectly!');
