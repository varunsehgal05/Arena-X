const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { GroupChat, Message } = require('../models/index');
const User = require('../models/User');
const { groupKey, invalidateGroup } = require('../utils/chatCache');
const redis = require('../utils/redis');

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
      content: `🎉 ${req.user.username || req.user.name || "System"} created the group "${name}".`,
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
      content: `👋 ${req.user.username || req.user.name || "System"} joined the group.`,
    });
    await invalidateGroup(group._id);

    res.json({ success: true, message: 'Joined group successfully', group });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/add-member — Add a user directly to the group chat
router.post('/:groupId/add-member', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: 'userId is required' });

    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.map(id => id.toString()).includes(req.user.id.toString())) {
      return res.status(403).json({ success: false, message: 'You must be a member of this group to invite friends' });
    }

    const addedUser = await User.findById(userId);
    if (!addedUser) return res.status(404).json({ success: false, message: 'User not found' });

    const addedUserIdStr = addedUser._id.toString();
    if (group.members.some(m => m.toString() === addedUserIdStr)) {
      return res.status(400).json({ success: false, message: 'User is already in this group' });
    }

    group.members.push(addedUser._id);
    await group.save();

    await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content: `👋 ${req.user.username || req.user.name || "System"} added ${addedUser.username || addedUser.name || "User"} to the group.`,
    });
    await invalidateGroup(groupId);

    res.json({ success: true, message: 'Friend added to group successfully', group });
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
      await invalidateGroup(groupId);
      return res.json({ success: true, message: 'Group disbanded as no members were left' });
    }

    await group.save();

    // Create system message
    await Message.create({
      sender: req.user.id,
      group: group._id,
      channel: 'group',
      content: `🚶 ${req.user.username || req.user.name || "System"} left the group.`,
    });
    await invalidateGroup(groupId);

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

    const cacheKey = groupKey(groupId);
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: JSON.parse(cached) });
    }

    const messages = await Message.find({ group: groupId, channel: 'group' })
      .populate('sender', 'name username tag avatar role')
      .sort('createdAt');

    await redis.set(cacheKey, JSON.stringify(messages), { EX: 300 });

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
    await invalidateGroup(groupId);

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

    if (!group.members.map(id => id.toString()).includes(req.user.id.toString())) {
      return res.status(403).json({ success: false, message: 'You must be a member to call' });
    }

    const callId = `call-${Date.now()}`;
    const activeCall = {
      id: callId,
      type: type || 'voice',
      participants: [req.user.id.toString()],
      startedAt: new Date()
    };

    group.activeCall = activeCall;
    await group.save();

    // Create system message notifying the call started
    await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content: `📞 Started a group ${type || 'voice'} call. Click to join!`,
    });

    const { trigger } = require('../utils/pusher');
    if (group.members) {
      for (const memberId of group.members) {
        if (memberId.toString() !== req.user.id.toString()) {
          await trigger(`private-user-${memberId.toString()}`, 'group-call-initiated', {
            groupId,
            activeCall
          });
        }
      }
    }

    res.json({
      success: true,
      message: 'Call initiated successfully',
      data: {
        activeCall
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/call/join — Join group call
router.post('/:groupId/call/join', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.members.map(id => id.toString()).includes(req.user.id.toString())) {
      return res.status(403).json({ success: false, message: 'You must be a member to join call' });
    }

    if (!group.activeCall || !group.activeCall.id) {
      return res.status(400).json({ success: false, message: 'No active call in this group' });
    }

    const participants = group.activeCall.participants || [];
    const userId = req.user.id.toString();
    if (!participants.includes(userId)) {
      participants.push(userId);
      group.activeCall.participants = participants;
      await group.save();
    }

    const { trigger } = require('../utils/pusher');
    if (group.members) {
      for (const memberId of group.members) {
        if (memberId.toString() !== req.user.id.toString()) {
          await trigger(`private-user-${memberId.toString()}`, 'group-call-member-joined', {
            groupId,
            userId,
            activeCall: group.activeCall
          });
        }
      }
    }

    res.json({ success: true, message: 'Joined call successfully', data: { activeCall: group.activeCall } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/call/leave — Leave group call
router.post('/:groupId/call/leave', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (!group.activeCall || !group.activeCall.id) {
      return res.status(400).json({ success: false, message: 'No active call in this group' });
    }

    let participants = group.activeCall.participants || [];
    const userId = req.user.id.toString();
    participants = participants.filter(id => id !== userId);
    
    const { trigger } = require('../utils/pusher');

    if (participants.length === 0) {
      group.activeCall = null;
      await group.save();

      // Create system message notifying the call ended
      await Message.create({
        sender: req.user.id,
        group: groupId,
        channel: 'group',
        content: `📞 Group call ended.`,
      });

      if (group.members) {
        for (const memberId of group.members) {
          await trigger(`private-user-${memberId.toString()}`, 'group-call-ended', { groupId });
        }
      }
    } else {
      group.activeCall.participants = participants;
      await group.save();

      if (group.members) {
        for (const memberId of group.members) {
          if (memberId.toString() !== req.user.id.toString()) {
            await trigger(`private-user-${memberId.toString()}`, 'group-call-member-left', {
              groupId,
              userId,
              activeCall: group.activeCall
            });
          }
        }
      }
    }

    res.json({ success: true, message: 'Left call successfully', data: { activeCall: group.activeCall } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/call/end — End group call force
router.post('/:groupId/call/end', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    group.activeCall = null;
    await group.save();

    // Create system message notifying the call ended
    await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content: `📞 Group call ended.`,
    });

    const { trigger } = require('../utils/pusher');
    if (group.members) {
      for (const memberId of group.members) {
        await trigger(`private-user-${memberId.toString()}`, 'group-call-ended', { groupId });
      }
    }

    res.json({ success: true, message: 'Group call ended successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/groups/:groupId/call/add-user — Add a user to an active group call (and the group chat itself)
router.post('/:groupId/call/add-user', protect, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { addUserId } = req.body;

    if (!addUserId) {
      return res.status(400).json({ success: false, message: 'addUserId is required' });
    }

    const User = require('../models/User');

    const group = await GroupChat.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const addedUser = await User.findById(addUserId);
    if (!addedUser) return res.status(404).json({ success: false, message: 'User to add not found' });

    // 1. Add user to group members if not already there
    const addedUserIdStr = addedUser._id.toString();
    const isMember = group.members.some(m => m.toString() === addedUserIdStr);
    if (!isMember) {
      group.members.push(addedUser._id);
    }

    // 2. Add user to active call participants if call exists and user not already participating
    if (group.activeCall) {
      const isParticipant = group.activeCall.participants.includes(addedUserIdStr);
      if (!isParticipant) {
        group.activeCall.participants.push(addedUserIdStr);
      }
    } else {
      group.activeCall = {
        id: `call-${Date.now()}`,
        type: 'voice',
        participants: [req.user.id.toString(), addedUserIdStr],
        startedAt: new Date()
      };
    }

    await group.save();

    // Create system message notifying user was added
    await Message.create({
      sender: req.user.id,
      group: groupId,
      channel: 'group',
      content: `📞 ${addedUser.username || addedUser.name || "User"} was added to the call.`,
    });
    await invalidateGroup(groupId);

    const { trigger } = require('../utils/pusher');

    // Notify all members of the group call (including the new user and old members)
    if (group.members) {
      for (const memberId of group.members) {
        const memberIdStr = memberId.toString();
        if (memberIdStr === addedUserIdStr) {
          // Tell the added user that they have been added to the group call (opens incoming call overlay)
          await trigger(`private-user-${memberIdStr}`, 'group-call-initiated', {
            groupId,
            activeCall: group.activeCall,
            group
          });
        } else if (memberIdStr !== req.user.id.toString()) {
          // Tell other members that a new user joined the group call
          await trigger(`private-user-${memberIdStr}`, 'group-call-member-joined', {
            groupId,
            activeCall: group.activeCall
          });
        }
      }
    }

    res.json({
      success: true,
      message: 'User added to group call successfully',
      activeCall: group.activeCall,
      group
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// POST /api/groups/:id/invite -> Creates a Notification invite record for the user
router.post('/:id/invite', protect, async (req, res) => {
  const { targetUserId } = req.body;
  if (!targetUserId) return res.status(400).json({ success: false, message: 'targetUserId required' });

  const group = await GroupChat.findById(req.params.id);
  if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

  // Disallow duplicate invites
  const existing = await require('../models/Notification').findOne({
    user: targetUserId,
    type: 'system',
    'meta.groupId': group._id
  });
  if (existing) return res.status(200).json({ success: true, message: 'Already invited' });

  await require('../models/Notification').create({
    user: targetUserId,
    sender: req.user.id,
    type: 'system',
    message: `You have been invited to join the group "${group.name}"`,
    meta: { groupId: group._id, inviteCode: group.inviteCode }
  });
  res.json({ success: true, message: 'Invite sent' });
});

module.exports = router;
