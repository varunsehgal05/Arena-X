const fs = require('fs');

// Patch groups.js to handle /invite which creates a Notification of type group_invite
// The frontend My Requests page (or Messages Requests) can fetch this.
let groups = fs.readFileSync('backend/routes/groups.js', 'utf8');

const inviteRoute = `
// POST /api/groups/:id/invite -> Creates a Notification invite record for the user
router.post('/:id/invite', protect, async (req, res) => {
  const { targetUserId } = req.body;
  if (!targetUserId) return res.status(400).json({ success: false, message: 'targetUserId required' });

  const group = await GroupChat.findById(req.params.id);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

  // Disallow duplicate invites
  const existing = await require('../models/Notification').findOne({
    user: targetUserId,
    type: 'group_invite',
    'meta.groupId': group._id
  });
  if (existing) return res.status(200).json({ success: true, message: 'Already invited' });

  await require('../models/Notification').create({
    user: targetUserId,
    sender: req.user.id,
    type: 'group_invite',
    message: \`You have been invited to join the group "\${group.name}"\`,
    meta: { groupId: group._id, inviteCode: group.inviteCode }
  });
  res.json({ success: true, message: 'Invite sent' });
});
`;

if (!groups.includes('/:id/invite')) {
    groups = groups.replace(/module\.exports = router;/, inviteRoute + "\nmodule.exports = router;");
    fs.writeFileSync('backend/routes/groups.js', groups);
}

console.log("Patched Group Invites in Backend");
