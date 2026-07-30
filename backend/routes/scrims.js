const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Scrim } = require('../models/index');
const Clan = require('../models/Clan');

// @desc    Schedule a scrim request
// @route   POST /api/scrims
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    if (!req.user.isEmailVerified || !req.user.isPhoneVerified) {
      return res.status(403).json({ success: false, message: 'You must verify both your email and phone number in your profile before participating in scrims' });
    }
    const { teamAId, mode, region, scheduledAt, game, avgKD, members, note, contact } = req.body;

    const clan = await Clan.findById(teamAId);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    
    // Verify user is leader or mod of clan
    if (clan.leader.toString() !== req.user._id.toString() && !(clan.moderators && clan.moderators.includes(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Not authorized to request scrims for this clan' });
    }

    const scrim = await Scrim.create({
      teamA: teamAId,
      mode,
      region: region || 'IN',
      scheduledAt: scheduledAt || new Date(),
      game: game || 'codm',
      avgKD: Number(avgKD) || undefined,
      members: Number(members) || undefined,
      note,
      contact,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      data: scrim,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get all scrims (lobbies)
// @route   GET /api/scrims
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const now = new Date();

    // 1. Delete all pending scrim requests that are past their scheduled time
    await Scrim.deleteMany({
      status: 'pending',
      scheduledAt: { $lt: now }
    });

    // 2. Mark accepted/live scrims whose scheduled time is > 2 hours in the past as completed
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    await Scrim.updateMany(
      {
        status: { $in: ['accepted', 'live'] },
        scheduledAt: { $lt: twoHoursAgo }
      },
      {
        $set: { status: 'completed' }
      }
    );

    // 3. Find only active scrims (not completed/cancelled)
    const scrims = await Scrim.find({
      status: { $in: ['pending', 'accepted', 'live'] }
    })
      .populate({
        path: 'teamA',
        select: 'name logo tag wins losses leader',
        populate: { path: 'leader', select: 'name username avatar banned' },
      })
      .populate({
        path: 'teamB',
        select: 'name logo tag wins losses leader',
        populate: { path: 'leader', select: 'name username avatar banned' },
      })
      .sort('-createdAt');

    // Filter out scrims with deleted/banned users/leaders or deleted clans
    const filteredScrims = scrims.filter(scrim => {
      if (!scrim.teamA || !scrim.teamA.leader) return false;
      if (scrim.teamA.leader.banned) return false;
      
      if (scrim.status !== 'pending') {
        if (!scrim.teamB || !scrim.teamB.leader) return false;
        if (scrim.teamB.leader.banned) return false;
      }
      return true;
    });

    res.json({
      success: true,
      count: filteredScrims.length,
      data: filteredScrims,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Accept a scrim request
// @route   POST /api/scrims/:id/accept
// @access  Private
router.post('/:id/accept', protect, async (req, res, next) => {
  try {
    if (!req.user.isEmailVerified || !req.user.isPhoneVerified) {
      return res.status(403).json({ success: false, message: 'You must verify both your email and phone number in your profile before participating in scrims' });
    }
    const { teamBId } = req.body;
    const scrim = await Scrim.findById(req.params.id);

    if (!scrim) return res.status(404).json({ success: false, message: 'Scrim lobby not found' });
    if (scrim.status !== 'pending') return res.status(400).json({ success: false, message: 'Scrim lobby already filled' });

    // Verify scrim hasn't expired
    if (scrim.scheduledAt && new Date(scrim.scheduledAt) < new Date()) {
      return res.status(400).json({ success: false, message: 'Cannot challenge/accept an expired scrim request' });
    }

    const clanB = await Clan.findById(teamBId);
    if (!clanB) return res.status(404).json({ success: false, message: 'Accepting clan not found' });

    // Verify user is leader or mod of Clan B
    if (clanB.leader.toString() !== req.user._id.toString() && !(clanB.moderators && clanB.moderators.includes(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Not authorized to accept scrims for this clan' });
    }

    scrim.teamB = teamBId;
    scrim.status = 'accepted';
    await scrim.save();

    res.json({
      success: true,
      data: scrim,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Submit score/screenshot result
// @route   POST /api/scrims/:id/result
// @access  Private
router.post('/:id/result', protect, async (req, res, next) => {
  try {
    const { winnerId, scoreA, scoreB, screenshot } = req.body;
    const scrim = await Scrim.findById(req.params.id);

    if (!scrim) return res.status(404).json({ success: false, message: 'Scrim not found' });
    if (scrim.status !== 'accepted' && scrim.status !== 'live') {
      return res.status(400).json({ success: false, message: 'Result cannot be submitted for this scrim status' });
    }

    scrim.result = {
      winner: winnerId,
      scoreA,
      scoreB,
      screenshotA: screenshot || '',
      verified: false,
    };
    scrim.status = 'completed';
    await scrim.save();

    res.json({
      success: true,
      data: scrim,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Cancel a scrim booking
// @route   PATCH /api/scrims/:id/cancel
// @access  Private
router.patch('/:id/cancel', protect, async (req, res, next) => {
  try {
    const scrim = await Scrim.findById(req.params.id).populate('teamA').populate('teamB');
    if (!scrim) return res.status(404).json({ success: false, message: 'Scrim not found' });
    
    // Allow cancellation only if accepted or live
    if (scrim.status !== 'accepted' && scrim.status !== 'live' && scrim.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a scrim in this status' });
    }

    // Check auth
    let isAuthorized = false;
    if (scrim.teamA && (scrim.teamA.leader.toString() === req.user._id.toString() || (scrim.teamA.moderators && scrim.teamA.moderators.includes(req.user._id)))) {
      isAuthorized = true;
    }
    if (scrim.teamB && (scrim.teamB.leader.toString() === req.user._id.toString() || (scrim.teamB.moderators && scrim.teamB.moderators.includes(req.user._id)))) {
      isAuthorized = true;
    }

    if (!isAuthorized && req.user.role !== 'admin' && req.user.role !== 'owner') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this scrim' });
    }

    scrim.status = 'cancelled';
    await scrim.save();

    res.json({ success: true, message: 'Scrim cancelled successfully' });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete a pending scrim request
// @route   DELETE /api/scrims/:id
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const scrim = await Scrim.findById(req.params.id).populate('teamA');
    if (!scrim) return res.status(404).json({ success: false, message: 'Scrim not found' });
    
    if (scrim.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending scrim requests can be deleted' });
    }

    // Check auth
    if (!scrim.teamA || (scrim.teamA.leader.toString() !== req.user._id.toString() && !(scrim.teamA.moderators && scrim.teamA.moderators.includes(req.user._id)))) {
      if (req.user.role !== 'admin' && req.user.role !== 'owner') {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this scrim' });
      }
    }

    await scrim.deleteOne();
    res.json({ success: true, message: 'Scrim request deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
