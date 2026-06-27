const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { Report, PaymentRequest, WalletTransaction } = require('../models/index');
const Clan = require('../models/Clan');
const User = require('../models/User');

// Middleware to restrict access to Admins and Sub Admins
const adminOnly = [protect, authorize('admin', 'sub_admin')];

// @desc    Get platform statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
router.get('/stats', adminOnly, async (req, res, next) => {
  try {
    const userCount = await User.countDocuments();
    const clanCount = await Clan.countDocuments();
    const pendingDisputes = await Report.countDocuments({ status: 'pending' });
    const pendingPayments = await PaymentRequest.countDocuments({ status: { $in: ['pending', 'in_review'] } });

    res.json({
      success: true,
      data: {
        activeUsers: userCount,
        pendingDisputes,
        registeredClans: clanCount,
        pendingPayments,
        database: 'Connected (Atlas)'
      }
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get all reports (disputes)
// @route   GET /api/admin/reports
// @access  Private/Admin
router.get('/reports', adminOnly, async (req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'name tag')
      .populate('reported', 'name tag')
      .sort('-createdAt');

    res.json({
      success: true,
      data: reports
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Resolve or dismiss a dispute report
// @route   POST /api/admin/reports/:id/resolve
// @access  Private/Admin
router.post('/reports/:id/resolve', adminOnly, async (req, res, next) => {
  try {
    const { action, resolution } = req.body; // action: 'resolve' or 'dismiss'
    const report = await Report.findById(req.params.id);

    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });

    report.status = action === 'resolve' ? 'resolved' : 'dismissed';
    report.resolvedBy = req.user._id;
    report.resolution = resolution || 'Resolved by administrator';
    await report.save();

    // If resolved for cheating, ban the user!
    if (action === 'resolve' && report.reported) {
      await User.findByIdAndUpdate(report.reported, { banned: true });
    }

    res.json({
      success: true,
      data: report
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get pending clan verifications
// @route   GET /api/admin/clans/pending
// @access  Private/Admin
router.get('/clans/pending', adminOnly, async (req, res, next) => {
  try {
    const clans = await Clan.find({ status: 'pending' })
      .populate('leader', 'name tag');

    res.json({
      success: true,
      data: clans
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Verify clan registration (approve/reject)
// @route   POST /api/admin/clans/:id/verify
// @access  Private/Admin
router.post('/clans/:id/verify', adminOnly, async (req, res, next) => {
  try {
    const { action } = req.body; // action: 'approve' or 'reject'
    const clan = await Clan.findById(req.params.id);

    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    clan.status = action === 'approve' ? 'approved' : 'rejected';
    if (action === 'approve') {
      clan.verified = true;
      clan.verifiedAt = new Date();
      await User.findByIdAndUpdate(clan.leader, { role: 'clan_leader', clan: clan._id });
    } else {
      clan.verified = false;
      await User.findByIdAndUpdate(clan.leader, { role: 'player', clan: null });
    }
    await clan.save();

    res.json({
      success: true,
      data: clan
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Ban or Unban a user
// @route   POST /api/admin/users/:id/ban
// @access  Private/Admin
router.post('/users/:id/ban', adminOnly, async (req, res, next) => {
  try {
    const { banned, reason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.banned = banned;
    if (banned) {
      user.bannedReason = reason || 'Banned by administrator';
    } else {
      user.bannedReason = undefined;
    }
    await user.save();

    res.json({ success: true, message: `User has been ${banned ? 'banned' : 'unbanned'}`, data: user });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete/Disband a clan
// @route   DELETE /api/admin/clans/:id
// @access  Private/Admin
router.delete('/clans/:id', adminOnly, async (req, res, next) => {
  try {
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    // Clear clan reference for all members
    await User.updateMany({ clan: clan._id }, { clan: null, role: 'player' });

    await Clan.findByIdAndDelete(clan._id);
    res.json({ success: true, message: 'Clan deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete a tournament (with refunds if applicable)
// @route   DELETE /api/admin/tournaments/:id
// @access  Private/Admin
router.delete('/tournaments/:id', adminOnly, async (req, res, next) => {
  try {
    const Tournament = require('../models/Tournament');
    
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ success: false, message: 'Tournament not found' });

    // Refund entry fee if paid
    if (tournament.entryFee > 0 && tournament.teams && tournament.teams.length > 0) {
      for (const team of tournament.teams) {
        if (team.paid) {
          for (const playerId of team.players) {
            const player = await User.findById(playerId);
            if (player) {
              player.walletBalance += Number(tournament.entryFee);
              await player.save();
              await WalletTransaction.create({
                user: player._id,
                type: 'credit',
                amount: Number(tournament.entryFee),
                description: `Refund: Tournament Deleted — ${tournament.title}`,
                reference: tournament._id.toString(),
              });
            }
          }
        }
      }
    }

    await Tournament.findByIdAndDelete(tournament._id);
    res.json({ success: true, message: 'Tournament deleted and entries refunded' });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PAYMENT MANAGEMENT
// ============================================================

// @desc    Get all payment requests
// @route   GET /api/admin/payments
// @access  Private/Admin
router.get('/payments', adminOnly, async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;
    const payments = await PaymentRequest.find(query)
      .populate('user', 'name username tag avatar walletBalance')
      .populate('reviewedBy', 'name username')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
});

// @desc    Approve a payment request
// @route   POST /api/admin/payments/:id/approve
// @access  Private/Admin
router.post('/payments/:id/approve', adminOnly, async (req, res, next) => {
  try {
    const payment = await PaymentRequest.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    if (payment.status === 'approved') return res.status(400).json({ success: false, message: 'Already approved' });

    payment.status = 'approved';
    payment.reviewedBy = req.user._id;
    payment.reviewedAt = new Date();
    payment.adminNote = req.body.note || '';
    await payment.save();

    const user = await User.findById(payment.user);

    if (payment.type === 'deposit') {
      // Credit the amount to user wallet
      user.walletBalance += payment.amount;
      await user.save();
      await WalletTransaction.create({
        user: user._id,
        type: 'credit',
        amount: payment.amount,
        description: `Deposit approved — UPI Payment`,
        reference: payment._id.toString(),
        status: 'completed',
      });
    } else if (payment.type === 'withdraw') {
      // Amount already deducted when request was made, just record the transaction
      await WalletTransaction.create({
        user: user._id,
        type: 'debit',
        amount: payment.amount,
        description: `Withdrawal processed — Bank Transfer`,
        reference: payment._id.toString(),
        status: 'completed',
      });
    }

    res.json({ success: true, message: `Payment ${payment.type} approved`, data: payment });
  } catch (err) {
    next(err);
  }
});

// @desc    Reject a payment request
// @route   POST /api/admin/payments/:id/reject
// @access  Private/Admin
router.post('/payments/:id/reject', adminOnly, async (req, res, next) => {
  try {
    const payment = await PaymentRequest.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    if (payment.status === 'approved') return res.status(400).json({ success: false, message: 'Cannot reject an approved payment' });

    payment.status = 'rejected';
    payment.reviewedBy = req.user._id;
    payment.reviewedAt = new Date();
    payment.adminNote = req.body.note || 'Rejected by admin';
    await payment.save();

    // If it was a withdrawal, refund the held amount
    if (payment.type === 'withdraw') {
      const user = await User.findById(payment.user);
      user.walletBalance += payment.amount;
      await user.save();
    }

    res.json({ success: true, message: `Payment ${payment.type} rejected`, data: payment });
  } catch (err) {
    next(err);
  }
});

// @desc    Admin sends money directly to a user's wallet
// @route   POST /api/admin/payments/send-money
// @access  Private/Admin
router.post('/payments/send-money', adminOnly, async (req, res, next) => {
  try {
    const { userId, amount, description } = req.body;
    const parsedAmount = Number(amount);
    if (!userId || isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid user ID and amount required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.walletBalance += parsedAmount;
    await user.save();

    await WalletTransaction.create({
      user: user._id,
      type: 'credit',
      amount: parsedAmount,
      description: description || 'Admin credit — Prize/Reward',
      status: 'completed',
    });

    res.json({ success: true, message: `₹${parsedAmount} sent to ${user.name}`, balance: user.walletBalance });
  } catch (err) {
    next(err);
  }
});

// @desc    Get all chat safety violations
// @route   GET /api/admin/violations
// @access  Private/Admin
router.get('/violations', adminOnly, async (req, res, next) => {
  try {
    const { ChatViolation } = require('../models/index');
    const violations = await ChatViolation.find()
      .populate('user', 'name username tag avatar role banned bannedReason')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: violations });
  } catch (err) {
    next(err);
  }
});

// @desc    Get all users for admin console list
// @route   GET /api/admin/users
// @access  Private/Admin
router.get('/users', adminOnly, async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// @desc    Get all community posts
// @route   GET /api/admin/posts
// @access  Private/Admin
router.get('/posts', adminOnly, async (req, res, next) => {
  try {
    const { CommunityPost } = require('../models/Community');
    const posts = await CommunityPost.find()
      .populate('author', 'name username tag avatar')
      .populate('community', 'name')
      .sort('-createdAt')
      .limit(100);
    res.json({ success: true, data: posts });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete a community post
// @route   DELETE /api/admin/posts/:postId
// @access  Private/Admin
router.delete('/posts/:postId', adminOnly, async (req, res, next) => {
  try {
    const { CommunityPost } = require('../models/Community');
    const post = await CommunityPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ success: false, message: 'Community post not found' });

    await CommunityPost.findByIdAndDelete(req.params.postId);
    res.json({ success: true, message: 'Community post deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
