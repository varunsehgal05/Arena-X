const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { GroupChat, Message } = require('../models/index');
const User = require('../models/User');

// POST /api/groups — Create a new group chat
router.post('/', protect, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Group name is required' });

    // Generate random 6-character invite code
    let inviteCode;
    let isUnique = false;
    while (!isUnique) {
      inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const existing = await GroupChat.findOne({ inviteCode });
      if (!existing) isUnique = true;
    }

    const group = await GroupChat.create({
      name,
      inviteCode,
      creator: req.user.id,
      members: [req.user.id],
    });

    // Create system message
    await Message.create({
      sender: req.user.id,
      group: group._id,
      channel: 'group',
      content: `🎉 ${req.user.name} created the group "${name}".`,
    });

    res.status(201).json({ success: true, group });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/groups — Get all groups the user belongs to
router.get('/', protect, async (req, res) => {
  try {
    const groups = await GroupChat.find({ members: req.user.id })
      .populate('creator', 'name username avatar')
      .populate('members', 'name username avatar tag role');
    res.json({ success: true, data: groups });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/join/:inviteCode — Join group via invite link/code
router.post('/join/:inviteCode', protect, async (req, res) => {
  try {
    const { inviteCode } = req.params;
    const group = await GroupChat.findOne({ inviteCode });
    if (!group) return res.status(404).json({ success: false, message: 'Invalid invite code or group not found' });

    if (group.members.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You are already a member of this group' });
    }

    group.members.push(req.user.id);
    await group.save();

    // Create system message
    await Message.create({
      sender: req.user.id,
      group: group._id,
      channel: 'group',
      content: `👋 ${req.user.name} joined the group.`,
    });

    res.json({ success: true, message: 'Joined group successfully', group });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/leave/:groupId — Leave group chat
router.post('/leave/:groupId', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You are not a member of this group' });
    }

    group.members = group.members.filter((id) => id.toString() !== req.user.id.toString());
    
    if (group.members.length === 0) {
      await GroupChat.findByIdAndDelete(groupId);
      await Message.deleteMany({ group: groupId });
      return res.json({ success: true, message: 'Group disbanded as no members were left' });
    }

    await group.save();

    // Create system message
    await Message.create({
      sender: req.user.id,
      group: group._id,
      channel: 'group',
      content: `🚶 ${req.user.name} left the group.`,
    });

    res.json({ success: true, message: 'Left group successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/groups/:groupId/messages — Fetch group messages
router.get('/:groupId/messages', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You must be a member to read messages' });
    }

    const messages = await Message.find({ group: groupId, channel: 'group' })
      .populate('sender', 'name username tag avatar role')
      .sort('createdAt');

    res.json({ success: true, data: messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/messages — Send group message
router.post('/:groupId/messages', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { content } = req.body;
    if (!content) return res.status(400).json({ success: false, message: 'Message content is required' });

    const { moderateMessage } = require('../utils/moderator');
    const moderation = await moderateMessage(req.user.id, content);
    if (moderation.isViolating) {
      return res.status(400).json({
        success: false,
        message: moderation.message,
        violation: {
          type: moderation.type,
          warningNumber: moderation.warningNumber,
          isBanned: moderation.isBanned
        }
      });
    }

    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You must be a member to post messages' });
    }

    const message = await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name username tag avatar role');

    const { trigger } = require('../utils/pusher');
    if (group.members) {
      for (const memberId of group.members) {
        if (memberId.toString() !== req.user.id.toString()) {
          await trigger(`private-user-${memberId.toString()}`, 'message-received', {
            message: populated,
            channel: 'group'
          });
        }
      }
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/call/initiate — Start simulated call in group
router.post('/:groupId/call/initiate', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { type } = req.body; // 'voice' or 'video'
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You must be a member to call' });
    }

    // Create system message notifying the call started
    const message = await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content: `📞 Started a group ${type || 'voice'} call. Click to join!`,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name username tag avatar role');

    res.json({
      success: true,
      message: 'Call initiated successfully',
      data: {
        callId: `call-${Date.now()}`,
        groupId,
        type: type || 'voice',
        initiator: req.user.name,
        systemMessage: populated
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
