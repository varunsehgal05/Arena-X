const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Message } = require('../models/index');
const User = require('../models/User');
const { dmKey, clanKey, globalKey, invalidateDM, invalidateClan, invalidateGlobal } = require('../utils/chatCache');
const redis = require('../utils/redis');


// @desc    Send a message (DM or Clan)
// @route   POST /api/messages
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { recipientId, clanId, channel, content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    const userRecord = await User.findById(req.user._id);
    if (userRecord && userRecord.mutedUntil && userRecord.mutedUntil > Date.now()) {
      const minutesLeft = Math.ceil((userRecord.mutedUntil - Date.now()) / 60000);
      return res.status(403).json({ success: false, message: `You are temporarily muted due to chat violations. Try again in ${minutesLeft} minute(s).` });
    }

    const { moderateMessage } = require('../utils/moderator');
    const moderation = await moderateMessage(req.user._id, content);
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

    const activeChannel = channel || 'dm';
    if (activeChannel === 'clan') {
      if (!clanId) {
        return res.status(400).json({ success: false, message: 'clanId is required for clan channel' });
      }
      const Clan = require('../models/Clan');
      const clanInstance = await Clan.findById(clanId);
      if (!clanInstance) {
        return res.status(404).json({ success: false, message: 'Clan not found' });
      }
      const memberIds = (clanInstance.members || []).map(m => m.toString());
      if (!memberIds.includes(req.user._id.toString())) {
        return res.status(403).json({ success: false, message: 'You are not a member of this clan' });
      }
    } else if (activeChannel === 'tournament') {
      if (!req.body.tournamentId) {
        return res.status(400).json({ success: false, message: 'tournamentId is required for tournament channel' });
      }
    } else if (activeChannel === 'community') {
      if (!req.body.communityId) {
        return res.status(400).json({ success: false, message: 'communityId is required for community channel' });
      }
    } else if (activeChannel === 'tournament_dm') {
      if (!recipientId) return res.status(400).json({ success: false, message: 'recipientId is required' });
    }
    else {
      if (!recipientId) {
        return res.status(400).json({ success: false, message: 'recipientId is required for direct messages' });
      }
      const me = await User.findById(req.user._id).select('blockedUsers');
      const them = await User.findById(recipientId).select('blockedUsers banned');
      if (!them) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }
      if (them.banned) {
        return res.status(400).json({ success: false, message: 'Cannot send messages to this user' });
      }
      
      const meBlocked = me.blockedUsers?.map(id => id.toString()) || [];
      const themBlocked = them.blockedUsers?.map(id => id.toString()) || [];
      
      if (meBlocked.includes(recipientId.toString())) {
        return res.status(400).json({ success: false, message: 'You have blocked this user' });
      }
      if (themBlocked.includes(req.user._id.toString())) {
        return res.status(400).json({ success: false, message: 'This user has blocked you' });
      }

      // Automatically add recipient to sender's acceptedChats
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { acceptedChats: recipientId },
        $pull: { ignoredChats: recipientId }
      });
    }

    const message = await Message.create({
      sender: req.user._id,
      recipient: recipientId || null,
      clan: clanId || null,
      tournament: req.body.tournamentId || null,
      community: req.body.communityId || null,
      channel: channel || 'dm',
      content,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name tag avatar')
      .populate('recipient', 'name tag avatar');

    const { trigger } = require('../utils/pusher');
    if (activeChannel === 'clan') {
      const Clan = require('../models/Clan');
      const clanInstance = await Clan.findById(clanId);
      if (clanInstance && clanInstance.members) {
        for (const memberId of clanInstance.members) {
          if (memberId.toString() !== req.user._id.toString()) {
            await trigger(`private-user-${memberId.toString()}`, 'message-received', {
              message: populated,
              channel: 'clan'
            });
          }
        }
      }
      await invalidateClan(clanId);
    } else if (activeChannel === 'tournament') {
      await trigger(`tournament-${req.body.tournamentId}`, 'message-received', {
        message: populated,
        channel: 'tournament'
      });
    } else if (activeChannel === 'community') {
      await trigger(`community-${req.body.communityId}`, 'message-received', {
        message: populated,
        channel: 'community'
      });
    } else {
      await trigger(`private-user-${recipientId}`, 'message-received', {
        message: populated,
        channel: 'dm'
      });
      await invalidateDM(req.user._id, recipientId);
    }

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get chat history with a user (DMs)
// @route   GET /api/messages/dm/:recipientId
// @access  Private
router.get('/dm/:recipientId', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;

    const them = await User.findById(recipientId);
    if (!them) {
      return res.status(404).json({ success: false, message: 'Recipient not found' });
    }

    // Only mark messages as read if the recipient has accepted the chat request
    const me = await User.findById(req.user._id).select('acceptedChats');
    const acceptedList = me.acceptedChats?.map(id => id.toString()) || [];
    
    let readStatusUpdated = false;
    if (acceptedList.includes(recipientId)) {
      const updateResult = await Message.updateMany(
        { sender: recipientId, recipient: req.user._id, read: false },
        { read: true }
      );
      if (updateResult.modifiedCount > 0) {
        readStatusUpdated = true;
        const { trigger } = require('../utils/pusher');
        await trigger(`private-user-${recipientId}`, 'messages-read', {
          readerId: req.user._id.toString()
        });
        await invalidateDM(req.user._id, recipientId);
      }
    }

    const cacheKey = dmKey(req.user._id, recipientId);
    if (!readStatusUpdated) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({
          success: true,
          count: JSON.parse(cached).length,
          data: JSON.parse(cached),
        });
      }
    }

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, recipient: recipientId },
        { sender: recipientId, recipient: req.user._id },
      ],
      channel: 'dm',
    })
      .populate('sender', 'name tag avatar')
      .populate('recipient', 'name tag avatar')
      .sort('createdAt');

    await redis.set(cacheKey, JSON.stringify(messages), { EX: 300 });

    res.json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/clan/:clanId', protect, async (req, res, next) => {
  try {
    const { clanId } = req.params;

    const cacheKey = clanKey(clanId);
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        count: JSON.parse(cached).length,
        data: JSON.parse(cached),
      });
    }

    const messages = await Message.find({
      clan: clanId,
      channel: 'clan',
    })
      .populate('sender', 'name tag avatar')
      .sort('createdAt');

    await redis.set(cacheKey, JSON.stringify(messages), { EX: 300 });

    res.json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tournament/:tournamentId', protect, async (req, res, next) => {
  try {
    const { tournamentId } = req.params;

    const messages = await Message.find({
      tournament: tournamentId,
      channel: 'tournament',
    })
      .populate('sender', 'name tag avatar')
      .sort('createdAt');

    res.json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/community/:communityId', protect, async (req, res, next) => {
  try {
    const { communityId } = req.params;

    const messages = await Message.find({
      community: communityId,
      channel: 'community',
    })
      .populate('sender', 'name tag avatar')
      .sort('createdAt');

    res.json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (err) {
    next(err);
  }
});


// @desc    Get list of users you have messages with
// @route   GET /api/messages/channels
// @access  Private

// GET /api/messages/tournament_dm/:tournamentId/:partnerId
router.get('/tournament_dm/:tournamentId/:partnerId', protect, async (req, res, next) => {
  try {
    const { tournamentId, partnerId } = req.params;
    const items = await Message.find({
      tournament: tournamentId,
      channel: 'tournament_dm',
      $or: [
        { sender: req.user._id, recipient: partnerId },
        { sender: partnerId, recipient: req.user._id }
      ]
    }).populate('sender', 'name username avatar').sort('createdAt');
    res.status(200).json({ success: true, count: items.length, data: items || [] });
  } catch (err) {
    next(err);
  }
});

router.get('/channels', protect, async (req, res, next) => {
  try {
    const dms = await Message.find({
      $or: [{ sender: req.user._id }, { recipient: req.user._id }],
      channel: 'dm',
    }).sort('-createdAt');

    const chatPartners = new Set();
    dms.forEach(m => {
      if (m.sender && m.recipient) {
        const partnerId = m.sender.toString() === req.user._id.toString() 
          ? m.recipient.toString() 
          : m.sender.toString();
        chatPartners.add(partnerId);
      }
    });

    const users = await User.find({ _id: { $in: Array.from(chatPartners) } })
              .select('name username tag avatar level rank');

    const me = await User.findById(req.user._id).select('blockedUsers acceptedChats ignoredChats');
    const blockedList = me.blockedUsers?.map(id => id.toString()) || [];
    const acceptedList = me.acceptedChats?.map(id => id.toString()) || [];
    const ignoredList = me.ignoredChats?.map(id => id.toString()) || [];

    const mappedUsers = users.map(u => {
      const uId = u._id.toString();
      const isAccepted = acceptedList.includes(uId);
      const isIgnored = ignoredList.includes(uId);
      const isBlocked = blockedList.includes(uId);
      
      // Determine if they sent messages to us first, meaning it's a request
      // (a request is any partner who is not accepted and not ignored yet)
      const isRequest = !isAccepted && !isIgnored;

      return {
        ...u.toObject(),
        isAccepted,
        isIgnored,
        isBlocked,
        isRequest,
      };
    });

    res.json({
      success: true,
      data: mappedUsers,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Toggle block user
// @route   POST /api/messages/block/:userId
// @access  Private
router.post('/block/:userId', protect, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const me = await User.findById(req.user._id);
    const blockedList = me.blockedUsers?.map(id => id.toString()) || [];
    
    let isBlocked = false;
    if (blockedList.includes(userId)) {
      await User.findByIdAndUpdate(req.user._id, { $pull: { blockedUsers: userId } });
    } else {
      await User.findByIdAndUpdate(req.user._id, { 
        $addToSet: { blockedUsers: userId },
        $pull: { acceptedChats: userId }
      });
      isBlocked = true;
    }
    await invalidateDM(req.user._id, userId);
    
    res.json({
      success: true,
      message: isBlocked ? 'User blocked' : 'User unblocked',
      isBlocked,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Accept chat request from a user
// @route   POST /api/messages/accept/:userId
// @access  Private
router.post('/accept/:userId', protect, async (req, res, next) => {
  try {
    const { userId } = req.params;
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { acceptedChats: userId },
      $pull: { ignoredChats: userId }
    });
    
    // Mark messages as read upon accepting
    const updateResult = await Message.updateMany(
      { sender: userId, recipient: req.user._id, read: false },
      { read: true }
    );
    if (updateResult.modifiedCount > 0) {
      const { trigger } = require('../utils/pusher');
      await trigger(`private-user-${userId}`, 'messages-read', {
        readerId: req.user._id.toString()
      });
    }
    await invalidateDM(req.user._id, userId);
    
    res.json({
      success: true,
      message: 'Chat request accepted',
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Hide/Ignore chat request from a user
// @route   POST /api/messages/hide/:userId
// @access  Private
router.post('/hide/:userId', protect, async (req, res, next) => {
  try {
    const { userId } = req.params;
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { ignoredChats: userId },
      $pull: { acceptedChats: userId }
    });
    await invalidateDM(req.user._id, userId);
    
    res.json({
      success: true,
      message: 'Chat request hidden',
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete conversation history with a user
// @route   POST /api/messages/conversation/delete/:userId
// @access  Private
router.post('/conversation/delete/:userId', protect, async (req, res, next) => {
  try {
    const { userId } = req.params;
    await Message.deleteMany({
      $or: [
        { sender: req.user._id, recipient: userId },
        { sender: userId, recipient: req.user._id },
      ],
      channel: 'dm',
    });
    
    // Also remove from lists
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { acceptedChats: userId, ignoredChats: userId }
    });
    await invalidateDM(req.user._id, userId);
    
    res.json({
      success: true,
      message: 'Conversation deleted',
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Initiate simulated DM voice/video call
// @route   POST /api/messages/dm/:recipientId/call/initiate
// @access  Private
router.post('/dm/:recipientId/call/initiate', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    const { type } = req.body; // 'voice' or 'video'
    
    const me = await User.findById(req.user._id);
    const recipientUser = await User.findById(recipientId);
    if (!recipientUser) return res.status(404).json({ success: false, message: 'Recipient user not found' });

    // 1. Block Check
    const blockedList = recipientUser.blockedUsers?.map(id => id.toString()) || [];
    if (blockedList.includes(me._id.toString())) {
      return res.status(403).json({ success: false, message: 'You cannot call this user.' });
    }

    // 2. Privacy Check
    const privacy = recipientUser.callPrivacy || 'everyone';
    if (privacy === 'none') {
      return res.status(403).json({ success: false, message: 'This user is not accepting calls.' });
    }
    if (privacy === 'followers') {
      const followersList = recipientUser.followers?.map(id => id.toString()) || [];
      if (!followersList.includes(me._id.toString())) {
        return res.status(403).json({ success: false, message: 'You must be a follower to call this user.' });
      }
    }

    // 3. Rate Limit Check (max 3 calls per minute)
    const recentCalls = await Message.countDocuments({
      sender: me._id,
      channel: 'dm',
      content: { $regex: /Started a direct/ },
      createdAt: { $gte: new Date(Date.now() - 60000) }
    });
    if (recentCalls >= 3) {
      return res.status(429).json({ success: false, message: 'Too many calls placed recently. Please wait a moment.' });
    }

    // Create system message notifying the call started
    const message = await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      channel: 'dm',
      content: `📞 Started a direct ${type || 'voice'} call.`,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name tag avatar')
      .populate('recipient', 'name tag avatar');

    const { trigger, invalidateDM } = require('../utils/pusher');
    await invalidateDM(req.user._id, recipientId);

    const callId = `call-${Date.now()}`;
    await trigger(`private-user-${recipientId}`, 'call-initiated', {
      callId,
      initiator: {
        _id: me._id,
        name: me.name,
        avatar: me.avatar,
        tag: me.tag
      },
      type: type || 'voice'
    });

    res.json({
      success: true,
      message: 'DM Call initiated successfully',
      data: {
        callId,
        recipientId,
        type: type || 'voice',
        initiator: req.user.name,
        systemMessage: populated
      }
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Accept DM voice/video call
// @route   POST /api/messages/dm/:recipientId/call/accept
// @access  Private
router.post('/dm/:recipientId/call/accept', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    const { callId } = req.body;

    const { trigger, invalidateDM } = require('../utils/pusher');
    await trigger(`private-user-${recipientId}`, 'call-accepted', { callId });
    await invalidateDM(req.user._id, recipientId);

    // Create system message notifying the call answered
    await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      channel: 'dm',
      content: `📞 Call answered.`,
    });

    res.json({ success: true, message: 'Call accepted' });
  } catch (err) {
    next(err);
  }
});

// @desc    Decline DM voice/video call
// @route   POST /api/messages/dm/:recipientId/call/decline
// @access  Private
router.post('/dm/:recipientId/call/decline', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    const { callId } = req.body;

    const { trigger, invalidateDM } = require('../utils/pusher');
    await trigger(`private-user-${recipientId}`, 'call-declined', { callId });
    await invalidateDM(req.user._id, recipientId);

    // Create system message notifying the call declined
    await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      channel: 'dm',
      content: `📞 Call declined.`,
    });

    res.json({ success: true, message: 'Call declined' });
  } catch (err) {
    next(err);
  }
});

// @desc    End DM voice/video call
// @route   POST /api/messages/dm/:recipientId/call/end
// @access  Private
router.post('/dm/:recipientId/call/end', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    const { callId } = req.body;

    const { trigger, invalidateDM } = require('../utils/pusher');
    await trigger(`private-user-${recipientId}`, 'call-ended', { callId });
    await invalidateDM(req.user._id, recipientId);

    // Create system message notifying the call ended
    await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      channel: 'dm',
      content: `📞 Call ended.`,
    });

    res.json({ success: true, message: 'Call ended' });
  } catch (err) {
    next(err);
  }
});

// POST /api/messages/call/add-user — Escalate a 1:1 call to a group call by adding a new user
router.post('/call/add-user', protect, async (req, res, next) => {
  try {
    const { callId, recipientId, addUserId } = req.body;
    if (!recipientId || !addUserId) {
      return res.status(400).json({ success: false, message: 'recipientId and addUserId are required' });
    }

    const User = require('../models/User');
    const { GroupChat, Message } = require('../models/index');

    const me = await User.findById(req.user._id);
    const recipient = await User.findById(recipientId);
    const addedUser = await User.findById(addUserId);

    if (!me || !recipient || !addedUser) {
      return res.status(404).json({ success: false, message: 'One or more users not found' });
    }

    // Create a new Group Chat containing User A, User B, and User C
    const groupName = `Group Chat ${me.name}, ${recipient.name}, ${addedUser.name}`;
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const newGroup = await GroupChat.create({
      name: groupName,
      members: [me._id, recipient._id, addedUser._id],
      inviteCode,
      activeCall: {
        id: `call-${Date.now()}`,
        type: 'voice', // escalate to voice call by default
        participants: [me._id.toString(), recipient._id.toString(), addedUser._id.toString()],
        startedAt: new Date()
      }
    });

    // Create system message notifying the call escalated
    await Message.create({
      sender: req.user._id,
      group: newGroup._id,
      channel: 'group',
      content: `📞 call escalated to a group call.`,
    });

    const { trigger } = require('../utils/pusher');

    // Notify User B (current recipient) that the 1:1 call has escalated to a group call
    await trigger(`private-user-${recipient._id.toString()}`, 'call-escalated', {
      callId,
      newCallId: newGroup.activeCall.id,
      groupId: newGroup._id.toString(),
      activeCall: newGroup.activeCall,
      group: newGroup
    });

    // Notify User C (the added user) to join/receive the group call invitation
    await trigger(`private-user-${addedUser._id.toString()}`, 'group-call-initiated', {
      groupId: newGroup._id.toString(),
      activeCall: newGroup.activeCall,
      group: newGroup
    });

    res.json({
      success: true,
      message: 'Call escalated to group successfully',
      groupId: newGroup._id,
      activeCall: newGroup.activeCall,
      group: newGroup
    });
  } catch (err) {
    next(err);
  }
});


// @desc    Mark messages as read
// @route   POST /api/messages/read/:recipientId
// @access  Private
router.post('/read/:recipientId', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    
    // Enforce that we only mark read if the chat is accepted
    const me = await User.findById(req.user._id).select('acceptedChats');
    const acceptedList = me.acceptedChats?.map(id => id.toString()) || [];
    if (!acceptedList.includes(recipientId)) {
      return res.json({ success: true, message: 'Chat not accepted yet, skipped marking read' });
    }

    const updateResult = await Message.updateMany(
      { sender: recipientId, recipient: req.user._id, read: false },
      { read: true }
    );

    if (updateResult.modifiedCount > 0) {
      const { trigger } = require('../utils/pusher');
      await trigger(`private-user-${recipientId}`, 'messages-read', {
        readerId: req.user._id.toString()
      });
    }

    res.json({ success: true, message: 'Messages marked as read' });
  } catch (err) {
    next(err);
  }
});

// @desc    Get global chat history for a specific game
// @route   GET /api/messages/global
// @access  Private
router.get('/global', protect, async (req, res, next) => {
  try {
    const { game = 'codm' } = req.query;
    const cacheKey = globalKey(game);
    
    // Attempt cache retrieval
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({
          success: true,
          data: JSON.parse(cached)
        });
      }
    } catch (cacheErr) {
      // Bypassed: read from DB
    }

    const messages = await Message.find({
      channel: 'global',
      game: game
    })
      .populate('sender', 'name tag avatar')
      .sort('-createdAt')
      .limit(50);
    
    const result = messages.reverse();

    // Attempt cache write-through
    try {
      await redis.set(cacheKey, JSON.stringify(result), { EX: 60 });
    } catch (cacheErr) {
      // Bypassed
    }
    
    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Send a message to global chat for a specific game
// @route   POST /api/messages/global
// @access  Private
router.post('/global', protect, async (req, res, next) => {
  try {
    const { content, game = 'codm' } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    const userRecord = await User.findById(req.user._id);
    if (userRecord && userRecord.mutedUntil && userRecord.mutedUntil > Date.now()) {
      const minutesLeft = Math.ceil((userRecord.mutedUntil - Date.now()) / 60000);
      return res.status(403).json({ success: false, message: `You are temporarily muted due to chat violations. Try again in ${minutesLeft} minute(s).` });
    }

    const { moderateMessage } = require('../utils/moderator');
    const moderation = await moderateMessage(req.user._id, content);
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

    const message = await Message.create({
      sender: req.user._id,
      channel: 'global',
      game,
      content
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name tag avatar');

    // Invalidate global chat cache
    try {
      await invalidateGlobal(game);
    } catch (cacheErr) {
      // Bypassed
    }

    const { trigger } = require('../utils/pusher');
    await trigger(`global-chat-${game}`, 'message-received', {
      message: populated,
      channel: 'global'
    });

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
