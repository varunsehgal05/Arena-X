const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect, authorize } = require('../middleware/auth');
const Clan = require('../models/Clan');
const User = require('../models/User');

// GET /api/clans
router.get('/', async (req, res) => {
  try {
    const { recruiting, region } = req.query;
    const query = { banned: false };
    if (recruiting === 'true') query.recruiting = true;
    if (region) query.region = region;
    const clans = await Clan.find(query).populate('leader', 'name username avatar').sort({ 'stats.points': -1 });
    res.json({ success: true, count: clans.length, data: clans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/clans/:id
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Invalid Clan ID or Clan not found' });
    }
    const clan = await Clan.findById(req.params.id).populate('leader members', 'name username avatar codm.rank stats');
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    res.json({ success: true, data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans — create (requires verification later)
router.post('/', protect, async (req, res) => {
  try {
    const { name, tag, description, region } = req.body;

    // Check if user already leads a clan
    const userLeadingClan = await Clan.findOne({ leader: req.user.id });
    if (userLeadingClan) {
      return res.status(400).json({ success: false, message: 'You are already leading a clan. You can only lead 1 clan.' });
    }

    const existing = await Clan.findOne({ $or: [{ name }, { tag }] });
    if (existing) return res.status(400).json({ success: false, message: 'Clan name or tag already taken' });
    const clan = await Clan.create({ name, tag, description, region, leader: req.user.id, members: [req.user.id], status: 'pending' });
    // Update user role
    await User.findByIdAndUpdate(req.user.id, { clan: clan._id, role: 'clan_leader' });
    res.status(201).json({ success: true, data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/join
router.post('/:id/join', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    if (!clan.recruiting) return res.status(400).json({ success: false, message: 'Clan is not recruiting' });
    if (clan.members.length >= clan.maxMembers) return res.status(400).json({ success: false, message: 'Clan is full' });
    const memberIds = (clan.members || []).map((m) => m.toString());
    const userId = req.user._id?.toString() || req.user.id?.toString();
    if (memberIds.includes(userId)) return res.status(400).json({ success: false, message: 'Already a member' });
    clan.members.push(userId);
    await clan.save();
    await User.findByIdAndUpdate(userId, { clan: clan._id });
    res.json({ success: true, message: 'Joined clan!', data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/leave
router.post('/:id/leave', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    const userId = req.user._id?.toString() || req.user.id?.toString();
    const memberIds = (clan.members || []).map((m) => m.toString());

    // Verify user is a member
    if (!memberIds.includes(userId)) {
      return res.status(400).json({ success: false, message: 'You are not a member of this clan' });
    }

    // Check if user is the leader
    if (clan.leader.toString() === userId) {
      // If there are other members, they cannot leave without transferring leadership
      if (clan.members.length > 1) {
        return res.status(400).json({
          success: false,
          message: 'As the clan leader, you cannot leave the clan. You must transfer leadership to another member first.'
        });
      }

      // If they are the only member, disband the clan
      await User.findByIdAndUpdate(userId, { clan: null, role: 'player' });
      await Clan.findByIdAndDelete(clan._id);
      return res.json({ success: true, message: 'You were the last member. Clan disbanded successfully.' });
    }

    // Normal member leaving
    clan.members = memberIds.filter((m) => m !== userId);
    await clan.save();

    await User.findByIdAndUpdate(userId, { clan: null, role: 'player' });
    res.json({ success: true, message: 'Successfully left the clan' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/transfer-leadership
router.post('/:id/transfer-leadership', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    // Verify current user is the leader
    const userId = req.user._id?.toString() || req.user.id?.toString();
    if (clan.leader.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized: Only the clan leader can transfer leadership' });
    }

    const { newLeaderId } = req.body;
    if (!newLeaderId || !mongoose.Types.ObjectId.isValid(newLeaderId)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid new leader ID' });
    }

    if (String(newLeaderId) === userId) {
      return res.status(400).json({ success: false, message: 'You are already the leader' });
    }

    // Verify new leader is a member of the clan
    const memberIds = (clan.members || []).map((m) => m.toString());
    if (!memberIds.includes(String(newLeaderId))) {
      return res.status(400).json({ success: false, message: 'The target user is not a member of this clan' });
    }

    // Transfer leadership
    clan.leader = newLeaderId;
    await clan.save();

    // Update current leader's role to player
    await User.findByIdAndUpdate(req.user.id, { role: 'player' });
    // Update new leader's role to clan_leader
    await User.findByIdAndUpdate(newLeaderId, { role: 'clan_leader' });

    res.json({ success: true, message: 'Leadership transferred successfully', data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/kick/:userId
router.post('/:id/kick/:userId', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    // Verify current user is the leader
    if (clan.leader.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized: Only the clan leader can kick members' });
    }

    const { userId } = req.params;
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot kick yourself' });
    }

    const memberIds = (clan.members || []).map((m) => m.toString());

    // Verify user is a member of the clan
    if (!memberIds.includes(userId)) {
      return res.status(400).json({ success: false, message: 'User is not a member of this clan' });
    }

    // Remove member
    clan.members = memberIds.filter((m) => m !== userId);
    await clan.save();

    // Update kicked user document
    await User.findByIdAndUpdate(userId, { clan: null, role: 'player' });

    res.json({ success: true, message: 'Member kicked successfully', data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/clans/:id — disband clan
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    // Verify current user is the leader
    if (clan.leader.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized: Only the clan leader can disband the clan' });
    }

    // Clear clan reference and role for all members
    await User.updateMany({ clan: clan._id }, { clan: null, role: 'player' });

    // Delete clan
    await Clan.findByIdAndDelete(clan._id);

    res.json({ success: true, message: 'Clan disbanded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
