const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { RecruitmentPost } = require('../models/index');

// GET /api/recruitment?game=
router.get('/', async (req, res) => {
  try {
    const { game } = req.query;
    const query = { active: true };
    if (game && game !== 'All Games') query.game = game;

    const posts = await RecruitmentPost.find(query)
      .populate('user', 'name username tag avatar level codm.rank stats region playstyle')
      .sort('-createdAt')
      .limit(100);

    const validPosts = posts.filter(p => p.user != null);

    const data = validPosts.map(p => ({
      id: p._id,
      name: p.user.name,
      tag: p.user.tag || '',
      game: p.game,
      role: p.role,
      rank: p.rank || p.user.codm?.rank || 'Unranked',
      kd: p.kd ?? p.user.codm?.kd ?? 0,
      availability: p.availability || 'Flexible',
      bio: p.bio || '',
      avatar: p.user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.user.name || 'Player')}`
    }));

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/recruitment
router.post('/', protect, async (req, res) => {
  try {
    const { game, role, rank, kd, availability, bio } = req.body;
    if (!game || !role) {
      return res.status(400).json({ success: false, message: 'Game and role are required' });
    }

    await RecruitmentPost.updateMany({ user: req.user.id }, { active: false });

    const post = await RecruitmentPost.create({
      user: req.user.id,
      game,
      role,
      rank,
      kd,
      availability,
      bio,
      active: true,
    });

    res.status(201).json({ success: true, data: post });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/recruitment/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await RecruitmentPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (post.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    post.active = false;
    await post.save();
    res.json({ success: true, message: 'Listing removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/recruitment/:id/invite
router.post('/:id/invite', protect, async (req, res) => {
  try {
    const post = await RecruitmentPost.findById(req.params.id).populate('user');
    if (!post || !post.active) return res.status(404).json({ success: false, message: 'Listing not found or inactive' });

    if (post.user._id.toString() === req.user.id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot invite yourself' });
    }

    const { Message } = require('../models/index');
    const Clan = require('../models/Clan');

    const clan = await Clan.findOne({
      $or: [
        { leader: req.user.id },
        { moderators: req.user.id },
        { viceLeaders: req.user.id }
      ]
    });

    if (!clan) {
      return res.status(403).json({ success: false, message: 'Only clan leaders or vice leaders can invite players' });
    }

    const inviteText = `Hi ${post.user.name}, you have been invited to join the clan **${clan.name}** [${clan.tag}]. Please reply to this message to coordinate!`;

    await Message.create({
      sender: req.user.id,
      recipient: post.user._id,
      channel: 'dm',
      content: inviteText
    });

    res.json({ success: true, message: 'Invite sent successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
