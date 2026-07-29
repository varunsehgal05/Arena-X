const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const CreatorOffer = require('../models/CreatorOffer');
const User = require('../models/User');
const Clan = require('../models/Clan');
const Tournament = require('../models/Tournament');
const { createNotification } = require('../utils/notifications');
const mongoose = require('mongoose');

// @desc    Create a paid offer to a creator
// @route   POST /api/creator-offers
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { creatorId, tournamentId, lineupId, amount, message } = req.body;
    const senderId = req.user._id || req.user.id;

    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Offer amount must be greater than 0' });
    }

    const creator = await User.findById(creatorId);
    if (!creator || !creator.isCreator) {
      return res.status(400).json({ success: false, message: 'Invalid creator selected' });
    }

    const sender = await User.findById(senderId);
    if (sender.walletBalance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance for this offer' });
    }

    const clan = await Clan.findOne({ 'lineups._id': lineupId });
    if (!clan) {
      return res.status(400).json({ success: false, message: 'Invalid lineup selected' });
    }

    const offer = await CreatorOffer.create({
      sender: senderId,
      creator: creatorId,
      tournament: tournamentId,
      lineupId,
      amount,
      message
    });

    createNotification(creatorId, 'NEW_OFFER', `You have received a ₹${amount} offer from ${sender.username} to join their tournament lineup!`, `/messages`);

    res.status(201).json({ success: true, data: offer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @desc    Get user's incoming & outgoing offers
// @route   GET /api/creator-offers
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const incoming = await CreatorOffer.find({ creator: userId, status: 'pending' })
      .populate('sender', 'name username avatar')
      .populate('tournament', 'title game')
      .sort('-createdAt');

    const outgoing = await CreatorOffer.find({ sender: userId })
      .populate('creator', 'name username avatar')
      .populate('tournament', 'title game')
      .sort('-createdAt');

    res.json({ success: true, incoming, outgoing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @desc    Accept an offer
// @route   POST /api/creator-offers/:id/accept
// @access  Private
router.post('/:id/accept', protect, async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const userId = req.user._id || req.user.id;
    const offer = await CreatorOffer.findById(req.params.id).session(session);

    if (!offer) throw new Error('Offer not found');
    if (offer.creator.toString() !== userId.toString()) throw new Error('Not authorized');
    if (offer.status !== 'pending') throw new Error('Offer is already resolved');

    const sender = await User.findById(offer.sender).session(session);
    const creator = await User.findById(offer.creator).session(session);

    if (sender.walletBalance < offer.amount) {
      throw new Error('Sender no longer has sufficient funds');
    }

    // Deduct from sender, add to creator
    sender.walletBalance -= offer.amount;
    creator.walletBalance += offer.amount;
    await sender.save({ session });
    await creator.save({ session });

    // Add creator to clan lineup
    const clan = await Clan.findOne({ 'lineups._id': offer.lineupId }).session(session);
    if (clan) {
      const lineup = clan.lineups.id(offer.lineupId);
      if (lineup && !lineup.players.includes(offer.creator)) {
        lineup.players.push(offer.creator);
        await clan.save({ session });
      }
    }

    offer.status = 'accepted';
    await offer.save({ session });

    await session.commitTransaction();
    session.endSession();

    createNotification(sender._id, 'OFFER_ACCEPTED', `${creator.username} accepted your ₹${offer.amount} offer and joined the lineup!`, `/clans/${clan ? clan._id : ''}`);

    res.json({ success: true, data: offer });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ success: false, message: err.message });
  }
});

// @desc    Reject an offer
// @route   POST /api/creator-offers/:id/reject
// @access  Private
router.post('/:id/reject', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const offer = await CreatorOffer.findById(req.params.id);

    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    if (offer.creator.toString() !== userId.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (offer.status !== 'pending') return res.status(400).json({ success: false, message: 'Offer is already resolved' });

    offer.status = 'rejected';
    await offer.save();

    res.json({ success: true, data: offer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
