const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Message } = require('../models/index');
const User = require('../models/User');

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
    } else {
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
    } else {
      await trigger(`private-user-${recipientId}`, 'message-received', {
        message: populated,
        channel: 'dm'
      });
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

    // Only mark messages as read if the recipient has accepted the chat request
    const me = await User.findById(req.user._id).select('acceptedChats');
    const acceptedList = me.acceptedChats?.map(id => id.toString()) || [];
    
    if (acceptedList.includes(recipientId)) {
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
    }

    res.json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get clan group messages
// @route   GET /api/messages/clan/:clanId
// @access  Private
router.get('/clan/:clanId', protect, async (req, res, next) => {
  try {
    const { clanId } = req.params;

    const messages = await Message.find({
      clan: clanId,
      channel: 'clan',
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
    
    const recipientUser = await User.findById(recipientId);
    if (!recipientUser) return res.status(404).json({ success: false, message: 'Recipient user not found' });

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

    res.json({
      success: true,
      message: 'DM Call initiated successfully',
      data: {
        callId: `call-${Date.now()}`,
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

// @desc    Mark messages as read
// @route   POST /api/messages/read/:recipientId
// @access  Private
router.post('/read/:recipientId', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    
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

module.exports = router;
