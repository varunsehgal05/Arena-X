const fs = require('fs');

// 1. Patch GroupChat.js
let conv = fs.readFileSync('backend/models/GroupChat.js', 'utf8');
if (!conv.includes('isClanChat:')) {
    conv = conv.replace(
        /members: \[\{/g,
        `isClanChat: { type: Boolean, default: false },\n  clanId: { type: require('mongoose').Schema.Types.ObjectId, ref: 'Clan', required: function() { return this.isClanChat; } },\n  members: [{`
    );
    fs.writeFileSync('backend/models/GroupChat.js', conv);
}

// 2. Patch Clan.js
let clan = fs.readFileSync('backend/models/Clan.js', 'utf8');
const hooks = `

async function syncClanChat(clanDoc) {
  if (!clanDoc) return;
  const mongoose = require('mongoose');
  const GroupChat = mongoose.model('GroupChat');
  // Handle 'owner' instead of 'leader', and 'members.user' array format
  const membersList = clanDoc.members ? clanDoc.members.map(m => m.user ? m.user.toString() : m.toString()) : [];
  const ownerId = clanDoc.owner ? clanDoc.owner.toString() : null;
  const allMembers = [ownerId, ...membersList].filter(Boolean);
  const uniqueParticipants = [...new Set(allMembers)];

  let chat = await GroupChat.findOne({ clanId: clanDoc._id, isClanChat: true });
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  if (!chat) {
    if(!ownerId) return;
    await GroupChat.create({
      name: \`\${clanDoc.name} Chat\`,
      isClanChat: true,
      clanId: clanDoc._id,
      creator: ownerId,
      inviteCode,
      members: uniqueParticipants,
    });
  } else {
    chat.name = \`\${clanDoc.name} Chat\`;
    chat.members = uniqueParticipants;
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
// Replace the old bad hook if it existed
if (clan.includes('syncClanChat')) {
    clan = clan.replace(/async function syncClanChat[\s\S]*?\} catch \(error\) \{[\s\S]*?\n\}\);\n/g, '');
}
clan = clan.replace("module.exports = mongoose.model('Clan', clanSchema);", hooks + "\nmodule.exports = mongoose.model('Clan', clanSchema);");
fs.writeFileSync('backend/models/Clan.js', clan);

console.log('Hooked up Clan Chat Syncing USING GROUPCHAT!');
