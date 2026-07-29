const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Community, CommunityPost } = require('../models/Community');
const redis = require('../utils/redis');

// @desc    List all communities
// @route   GET /api/communities
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;
    const query = { banned: false };
    if (category) query.category = category;

    const communities = await Community.find(query)
      .populate('creator', 'name tag avatar')
      .sort('-createdAt');

    res.json({ success: true, count: communities.length, data: communities });
  } catch (err) {
    next(err);
  }
});

// @desc    Get community by ID
// @route   GET /api/communities/:id
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('creator', 'name tag avatar')
      .populate('members', 'name tag avatar');

    if (!community) return res.status(404).json({ success: false, message: 'Community not found' });
    
    // Get online count
    const onlineMembers = await redis.sCard(`community:${req.params.id}:online`);
    
    const communityObj = community.toObject();
    communityObj.onlineCount = onlineMembers || 0;

    res.json({ success: true, data: communityObj });
  } catch (err) {
    next(err);
  }
});

// @desc    Create community
// @route   POST /api/communities
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    if (!req.user.isCreator) {
      return res.status(403).json({ success: false, message: 'Only Content Creators can create communities' });
    }

    const { name, description, category, icon } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const existing = await Community.findOne({ $or: [{ name }, { slug }] });
    if (existing) return res.status(400).json({ success: false, message: 'Community name already taken' });

    const community = await Community.create({
      name, slug, description, category, icon,
      creator: req.user._id,
      members: [req.user._id],
    });

    res.status(201).json({ success: true, data: community });
  } catch (err) {
    next(err);
  }
});

// @desc    Join community
// @route   POST /api/communities/:id/join
// @access  Private
router.post('/:id/join', protect, async (req, res, next) => {
  try {
    const communityId = req.params.id;
    const userId = req.user._id || req.user.id;

    // Check if community exists
    const exists = await Community.exists({ _id: communityId });
    if (!exists) return res.status(404).json({ success: false, message: 'Community not found' });

    // Try to remove user from members (leave) if they are currently in the list
    const leaveResult = await Community.updateOne(
      { _id: communityId, members: userId },
      { $pull: { members: userId } }
    );

    if (leaveResult.modifiedCount > 0) {
      return res.json({ success: true, message: 'Left community' });
    }

    // Otherwise, add user to members (join) using $addToSet (prevents duplicates under race conditions)
    const joinResult = await Community.updateOne(
      { _id: communityId, members: { $ne: userId } },
      { $addToSet: { members: userId } }
    );

    if (joinResult.modifiedCount > 0) {
      return res.json({ success: true, message: 'Joined community!' });
    }

    // Safe fallback check to verify current state if both updates returned 0 modified count
    const updatedCommunity = await Community.findById(communityId);
    const isMemberNow = (updatedCommunity.members || []).map(m => m.toString()).includes(userId.toString());
    res.json({
      success: true,
      message: isMemberNow ? 'Joined community!' : 'Left community'
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Update user presence in community
// @route   POST /api/communities/:id/presence
// @access  Private
router.post('/:id/presence', protect, async (req, res, next) => {
  try {
    const communityId = req.params.id;
    const userId = req.user._id.toString();
    const key = `community:${communityId}:online`;
    
    // Add user to the Redis set
    await redis.sAdd(key, userId);
    // Set a rolling expiration on the entire set (e.g. 60 seconds)
    await redis.expire(key, 60);

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// @desc    Get community posts
// @route   GET /api/communities/:id/posts
// @access  Public
router.get('/:id/posts', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const posts = await CommunityPost.find({ community: req.params.id })
      .populate('author', 'name tag avatar')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit);

    const total = await CommunityPost.countDocuments({ community: req.params.id });

    res.json({
      success: true,
      count: posts.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: posts.map((p) => formatPost(p)),
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Create post in community
// @route   POST /api/communities/:id/posts
// @access  Private
router.post('/:id/posts', protect, async (req, res, next) => {
  try {
    const { text, videoUrl, caption } = req.body;
    if (!text && !videoUrl) return res.status(400).json({ success: false, message: 'Post text or video is required' });

    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ success: false, message: 'Community not found' });

    // Content safety check
    const { checkContentSafety } = require('../utils/profanityFilter');
    if (text) {
      const textCheck = checkContentSafety(text);
      if (textCheck.isViolating) {
        return res.status(400).json({ success: false, message: 'Your post contains prohibited content. Please use appropriate language.' });
      }
    }
    if (caption) {
      const captionCheck = checkContentSafety(caption);
      if (captionCheck.isViolating) {
        return res.status(400).json({ success: false, message: 'Your caption contains prohibited content. Please use appropriate language.' });
      }
    }

    const { sanitizeInput } = require('../utils/sanitizer');
    const sanitizedText = text ? sanitizeInput(text) : '';
    const sanitizedCaption = caption ? sanitizeInput(caption) : '';

    const post = await CommunityPost.create({
      community: req.params.id,
      author: req.user._id,
      text: sanitizedText,
      videoUrl: videoUrl || '',
      caption: sanitizedCaption,
    });

    const populated = await CommunityPost.findById(post._id)
      .populate('author', 'name tag avatar');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

function formatPost(post, userId) {
  const obj = post.toObject ? post.toObject() : { ...post };
  const winIds = (obj.winVotes || []).map((id) => id.toString());
  const lossIds = (obj.lossVotes || []).map((id) => id.toString());
  return {
    ...obj,
    winMatches: winIds.length,
    lossMatches: lossIds.length,
    userVotedWin: userId ? winIds.includes(userId) : false,
    userVotedLoss: userId ? lossIds.includes(userId) : false,
  };
}

// @desc    React to a community post (win/loss toggle)
// @route   POST /api/communities/:id/posts/:postId/react
// @access  Private
router.post('/:id/posts/:postId/react', protect, async (req, res, next) => {
  try {
    const { type } = req.body;
    if (!['win', 'loss'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Reaction type must be win or loss' });
    }

    const post = await CommunityPost.findById(req.params.postId);
    if (!post || post.community.toString() !== req.params.id) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const userId = req.user._id?.toString() || req.user.id?.toString();
    const winIds = (post.winVotes || []).map((id) => id.toString());
    const lossIds = (post.lossVotes || []).map((id) => id.toString());

    if (type === 'win') {
      if (winIds.includes(userId)) {
        post.winVotes = winIds.filter((id) => id !== userId);
      } else {
        post.winVotes = [...winIds, userId];
        post.lossVotes = lossIds.filter((id) => id !== userId);
      }
    } else {
      if (lossIds.includes(userId)) {
        post.lossVotes = lossIds.filter((id) => id !== userId);
      } else {
        post.lossVotes = [...lossIds, userId];
        post.winVotes = winIds.filter((id) => id !== userId);
      }
    }

    await post.save();
    const populated = await CommunityPost.findById(post._id)
      .populate('author', 'name tag avatar');

    res.json({ success: true, data: formatPost(populated, userId) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
