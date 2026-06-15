const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Community, CommunityPost } = require('../models/Community');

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
    res.json({ success: true, data: community });
  } catch (err) {
    next(err);
  }
});

// @desc    Create community
// @route   POST /api/communities
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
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
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ success: false, message: 'Community not found' });

    const userId = req.user._id?.toString() || req.user.id?.toString();
    const memberIds = (community.members || []).map((m) => m.toString());
    const isMember = memberIds.includes(userId);
    if (isMember) {
      community.members = memberIds.filter((m) => m !== userId);
      await community.save();
      return res.json({ success: true, message: 'Left community' });
    }

    community.members.push(userId);
    await community.save();
    res.json({ success: true, message: 'Joined community!' });
  } catch (err) {
    next(err);
  }
});

// @desc    Get community posts
// @route   GET /api/communities/:id/posts
// @access  Public
router.get('/:id/posts', async (req, res, next) => {
  try {
    const posts = await CommunityPost.find({ community: req.params.id })
      .populate('author', 'name tag avatar')
      .sort('-createdAt')
      .limit(50);

    res.json({
      success: true,
      count: posts.length,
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
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: 'Post text is required' });

    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ success: false, message: 'Community not found' });

    const post = await CommunityPost.create({
      community: req.params.id,
      author: req.user._id,
      text,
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
