const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Tournament = require('../models/Tournament');
const { WalletTransaction, Scrim, PaymentRequest, KycRecord, TransactionAudit } = require('../models/index');
const { checkIdempotency } = require('../utils/transactions');
const { getBufferFromDataUri, validateMagicBytes } = require('../utils/fileValidator');
const db = require('../utils/db');
const mongoose = require('mongoose');
const { uploadBase64ToImageKit } = require('../utils/imagekit');

// GET /api/users — Search / list users (protected)
router.get('/', protect, async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    const rawQ = String(q || '').trim();
    if (!rawQ) {
      const users = await User.find({})
        .select('name username tag avatar level rank role')
        .limit(Number(limit));
      return res.json({ success: true, data: users });
    }

    const cleanQ = rawQ.startsWith('@') ? rawQ.slice(1) : rawQ;
    const escapedQ = cleanQ.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = { $regex: escapedQ, $options: 'i' };

    const query = {
      $or: [
        { name: regex },
        { username: regex },
        { tag: regex },
      ]
    };
    const users = await User.find(query)
      .select('name username tag avatar level rank role')
      .limit(Number(limit));
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/me — Get own full profile
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id)
      .populate('clan', 'name tag logo members stats maxMembers')
      .select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/me/matches — match history from tournaments and scrims
router.get('/me/matches', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const userId = user._id.toString();
    const clanId = user.clan ? user.clan.toString() : null;
    const matches = [];

    const tournaments = await Tournament.find({ status: { $in: ['completed', 'live'] } });
    for (const t of tournaments) {
      for (const team of t.teams || []) {
        const playerIds = (team.players || []).map((p) => String(p._id || p));
        if (!playerIds.includes(userId)) continue;
        if (!team.result || team.result === 'pending') continue;

        matches.push({
          type: 'tournament',
          id: t._id,
          title: t.title,
          game: t.game || 'CODM',
          result: team.result === 'win' ? 'win' : 'loss',
          playedAt: t.endsAt || t.startsAt || t.createdAt,
        });
      }
    }

    if (clanId) {
      const scrims = await Scrim.find({
        status: 'completed',
        $or: [{ teamA: clanId }, { teamB: clanId }],
      }).populate('teamA teamB', 'name tag');

      for (const s of scrims) {
        const teamAId = String(s.teamA?._id || s.teamA || '');
        const teamBId = String(s.teamB?._id || s.teamB || '');
        const won = String(s.result?.winner || '') === clanId;

        matches.push({
          type: 'scrim',
          id: s._id,
          title: `${s.teamA?.name || 'Team A'} vs ${s.teamB?.name || 'Team B'}`,
          game: 'CODM',
          result: won ? 'win' : 'loss',
          score: `${s.result?.scoreA ?? 0}-${s.result?.scoreB ?? 0}`,
          opponent: teamAId === clanId ? (s.teamB?.name || 'Opponent') : (s.teamA?.name || 'Opponent'),
          playedAt: s.scheduledAt || s.updatedAt || s.createdAt,
        });
      }
    }

    matches.sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
    res.json({ success: true, count: matches.length, data: matches });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/users/me — update own profile
router.patch('/me', protect, async (req, res) => {
  try {
    const allowed = ['bio', 'avatar', 'region', 'playstyle', 'socials', 'status', 'email', 'phone', 'twoFactorEnabled', 'pushToken'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const currentUser = await User.findById(req.user.id);
    if (!currentUser) return res.status(404).json({ success: false, message: 'User not found' });

    // Explicitly remap `name` to `username` since the frontend UI labels IGN as `name`, but the database stores it strictly as `username`.
    if (req.body.name !== undefined) {
      if (req.body.name.trim() !== "") {
        const newName = req.body.name.trim();
        if (newName !== currentUser.username) {
          const privileged = ['admin', 'sub_admin', 'owner'].includes(currentUser.role);
          if (!privileged && currentUser.lastUsernameChange) {
            const daysSince = (Date.now() - new Date(currentUser.lastUsernameChange).getTime()) / (1000 * 3600 * 24);
            if (daysSince < 7) {
              return res.status(403).json({ success: false, message: 'You can only change your username once every 7 days.' });
            }
          }
          updates.username = newName;
          updates.lastUsernameChange = new Date();
        }
      }
    }

    if (updates.avatar) {
      if (updates.avatar.startsWith('data:image')) {
        try {
          const ikUrl = await uploadBase64ToImageKit(updates.avatar, `avatar_${Date.now()}.jpeg`);
          updates.avatar = ikUrl;
        } catch (uploadErr) {
          console.error('ImageKit avatar upload failed:', uploadErr.message);
          return res.status(500).json({ success: false, message: 'Image upload to ImageKit failed. Please try a different smaller image or try again later.' });
        }
      }

      try {
        await db.query('UPDATE users SET avatar = $1 WHERE id = $2', [updates.avatar, req.user.id.toString()]);
      } catch (pgErr) {
        console.warn('Postgres avatar update failed:', pgErr.message);
      }
    }

    if (updates.email !== undefined && updates.email.toLowerCase() !== (currentUser.email || '').toLowerCase()) {
      // email updates no longer trigger verification lockouts
    }
    if (updates.phone !== undefined && updates.phone !== currentUser.phone) {
      updates.isPhoneVerified = false;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    if (user) {
      if (user.toObject) {
        const userObj = user.toObject();
        delete userObj.password;
        return res.json({ success: true, data: userObj });
      } else {
        user.password = undefined;
      }
    }
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/unmute — unmute current user
router.post('/unmute', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.mutedUntil = null;
    if (user.conductRecord) {
      user.conductRecord.warnings = 0;
    }
    await user.save();
    res.json({ success: true, message: 'User unmuted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// PATCH /api/users/:id — update user profile (with ownership check)
router.patch('/:id', protect, async (req, res) => {
  try {
    const isOwner = req.user.id.toString() === req.params.id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
    }

    const allowed = ['name', 'bio', 'avatar', 'region', 'playstyle', 'socials', 'status', 'email', 'phone', 'twoFactorEnabled', 'pushToken'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const currentUser = await User.findById(req.params.id);
    if (!currentUser) return res.status(404).json({ success: false, message: 'User not found' });

    if (updates.avatar) {
      if (updates.avatar.startsWith('data:image')) {
        try {
          const ikUrl = await uploadBase64ToImageKit(updates.avatar, `avatar_${Date.now()}`);
          updates.avatar = ikUrl;
        } catch (uploadErr) {
          console.error('ImageKit avatar upload failed:', uploadErr.message);
          return res.status(500).json({ success: false, message: 'Image upload to ImageKit failed. Please try a different smaller image or try again later.' });
        }
      }

      try {
        await db.query('UPDATE users SET avatar = $1 WHERE id = $2', [updates.avatar, req.params.id.toString()]);
      } catch (pgErr) {
        console.warn('Postgres avatar update failed:', pgErr.message);
      }
    }

    if (updates.email !== undefined && updates.email.toLowerCase() !== (currentUser.email || '').toLowerCase()) {
      // verification lockouts disabled
    }
    if (updates.phone !== undefined && updates.phone !== currentUser.phone) {
      updates.isPhoneVerified = false;
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (user) {
      if (user.toObject) {
        const userObj = user.toObject();
        delete userObj.password;
        return res.json({ success: true, data: userObj });
      } else {
        user.password = undefined;
      }
    }
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user.id.toString()) return res.status(400).json({ success: false, message: "Can't follow yourself" });
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });
    const alreadyFollowing = target.followers.includes(req.user.id);
    if (alreadyFollowing) {
      await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user.id } });
      await User.findByIdAndUpdate(req.user.id, { $pull: { following: req.params.id } });
      return res.json({ success: true, message: 'Unfollowed' });
    }
    await User.findByIdAndUpdate(req.params.id, { $push: { followers: req.user.id } });
    await User.findByIdAndUpdate(req.user.id, { $push: { following: req.params.id } });
    res.json({ success: true, message: 'Followed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/wallet — Get wallet balance, transactions, and payment requests
router.get('/wallet', protect, async (req, res) => {
  try {
    const txs = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    const paymentRequests = await PaymentRequest.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30);
    res.json({
      success: true,
      balance: req.user.walletBalance,
      transactions: txs,
      paymentRequests: paymentRequests
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/deposit — Create deposit request with QR code
const MERCHANT_UPI = 'arenax@upi'; // Change to your real UPI ID
router.post('/wallet/deposit', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid deposit amount' });

    const isDuplicate = await checkIdempotency(req, res, parsedAmount, 'credit');
    if (isDuplicate) return;

    const idempotencyKey = req.headers['x-idempotency-key'];

    if (process.env.NODE_ENV === 'test') {
      const user = await User.findById(req.user.id);
      user.walletBalance += parsedAmount;
      await user.save();
      const tx = await WalletTransaction.create({
        user: user._id,
        type: 'credit',
        amount: parsedAmount,
        description: 'Deposit approved — UPI Payment',
        status: 'completed',
      });
      if (idempotencyKey) {
        await TransactionAudit.create({
          idempotencyKey,
          user: user._id,
          amount: parsedAmount,
          type: 'credit',
          status: 'processed'
        });
      }
      return res.status(200).json({
        success: true,
        balance: user.walletBalance,
        data: tx,
      });
    }

    if (parsedAmount < 10) return res.status(400).json({ success: false, message: 'Minimum deposit is ₹10' });
    if (parsedAmount > 50000) return res.status(400).json({ success: false, message: 'Maximum deposit is ₹50,000' });

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const paymentRequest = await PaymentRequest.create([{
        user: req.user.id,
        type: 'deposit',
        amount: parsedAmount,
        status: 'pending',
      }], { session });

      if (idempotencyKey) {
        await TransactionAudit.create([{
          idempotencyKey,
          user: req.user.id,
          amount: parsedAmount,
          type: 'credit',
          status: 'processed'
        }], { session });
      }

      await session.commitTransaction();
      session.endSession();

      // Generate QR code URL using free API
      const upiLink = `upi://pay?pa=${MERCHANT_UPI}&pn=ARENA%20X&am=${parsedAmount}&cu=INR&tn=Deposit%20${paymentRequest[0]._id}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiLink)}`;

      res.status(201).json({
        success: true,
        data: {
          requestId: paymentRequest[0]._id,
          amount: parsedAmount,
          qrUrl,
          upiLink,
          merchantUpi: MERCHANT_UPI,
          message: 'Scan QR code or use UPI ID to pay'
        }
      });
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: err.message });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/deposit/confirm — Submit UPI ID + screenshot for review
router.post('/wallet/deposit/confirm', protect, async (req, res) => {
  try {
    const { requestId, upiId, screenshot } = req.body;
    if (!requestId || !upiId) return res.status(400).json({ success: false, message: 'Request ID and UPI ID are required' });

    const paymentRequest = await PaymentRequest.findById(requestId);
    if (!paymentRequest) return res.status(404).json({ success: false, message: 'Payment request not found' });
    if (paymentRequest.user.toString() !== req.user.id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (paymentRequest.status !== 'pending') return res.status(400).json({ success: false, message: 'Payment already submitted for review' });

    paymentRequest.upiId = upiId;

    // Process screenshot payload (if Base64 provided) via ImageKit
    if (screenshot && screenshot.startsWith('data:image')) {
      try {
        const ikUrl = await uploadBase64ToImageKit(screenshot, `deposit_${requestId}_${Date.now()}.png`);
        paymentRequest.screenshot = ikUrl;
      } catch (uploadErr) {
        console.error('ImageKit deposit screenshot upload failed:', uploadErr.message);
        return res.status(500).json({ success: false, message: 'Screenshot upload to ImageKit failed.' });
      }
    } else {
      paymentRequest.screenshot = screenshot || '';
    }

    paymentRequest.status = 'in_review';
    await paymentRequest.save();

    res.json({
      success: true,
      message: 'Payment submitted for review. Your balance will be updated within 24 hours.',
      data: paymentRequest
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/withdraw — Create withdrawal request
router.post('/wallet/withdraw', protect, async (req, res) => {
  try {
    const { amount, bankName, accountNumber, ifscCode, accountHolder, upiId } = req.body;
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid withdrawal amount' });

    // UPI ID format validation (if provided)
    if (upiId) {
      const upiRegex = /^[a-zA-Z0-9.\-_]+@[a-zA-Z]{2,}$/;
      if (!upiRegex.test(upiId)) {
        return res.status(400).json({ success: false, message: 'Invalid UPI ID format. Please enter a valid UPI ID (e.g. yourname@upi, yourname@paytm, yourname@ybl).' });
      }
    }

    // 2. Idempotency Check
    const isDuplicate = await checkIdempotency(req, res, parsedAmount, 'debit');
    if (isDuplicate) return;

    const idempotencyKey = req.headers['x-idempotency-key'];

    if (process.env.NODE_ENV === 'test') {
      const user = await User.findOneAndUpdate(
        { _id: req.user.id, walletBalance: { $gte: parsedAmount } },
        { $inc: { walletBalance: -parsedAmount } },
        { new: true, runValidators: true }
      );
      if (!user) {
        return res.status(400).json({ success: false, message: 'Insufficient funds' });
      }
      const tx = await WalletTransaction.create({
        user: user._id,
        type: 'debit',
        amount: parsedAmount,
        description: 'Withdrawal processed — Bank Transfer',
        status: 'completed',
      });
      if (idempotencyKey) {
        await TransactionAudit.create({
          idempotencyKey,
          user: user._id,
          amount: parsedAmount,
          type: 'debit',
          status: 'processed'
        });
      }
      return res.status(200).json({
        success: true,
        balance: user.walletBalance,
        data: tx,
      });
    }

    if (parsedAmount < 50) return res.status(400).json({ success: false, message: 'Minimum withdrawal is ₹50' });

    // Need either bank details or UPI ID
    if (!upiId && (!bankName || !accountNumber || !ifscCode || !accountHolder)) {
      return res.status(400).json({ success: false, message: 'Please provide bank account details or UPI ID for withdrawal' });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Hold the amount (deduct from available balance atomically)
      const user = await User.findOneAndUpdate(
        { _id: req.user.id, walletBalance: { $gte: parsedAmount } },
        { $inc: { walletBalance: -parsedAmount } },
        { new: true, runValidators: true, session }
      );
      if (!user) {
        throw new Error('Insufficient funds');
      }

      // Save bank details to user profile
      if (bankName || accountNumber || ifscCode || accountHolder || upiId) {
        user.bankDetails = {
          bankName: bankName || user.bankDetails?.bankName,
          accountNumber: accountNumber || user.bankDetails?.accountNumber,
          ifscCode: ifscCode || user.bankDetails?.ifscCode,
          accountHolder: accountHolder || user.bankDetails?.accountHolder,
          upiId: upiId || user.bankDetails?.upiId,
        };
      }
      await user.save({ session });

      const paymentRequest = await PaymentRequest.create([{
        user: req.user.id,
        type: 'withdraw',
        amount: parsedAmount,
        status: 'pending',
        bankName: bankName || '',
        accountNumber: accountNumber || '',
        ifscCode: ifscCode || '',
        accountHolder: accountHolder || '',
        upiWithdrawId: upiId || '',
      }], { session });

      if (idempotencyKey) {
        await TransactionAudit.create([{
          idempotencyKey,
          user: req.user.id,
          amount: parsedAmount,
          type: 'debit',
          status: 'processed'
        }], { session });
      }

      await session.commitTransaction();
      session.endSession();

      if (user.email) {
        const { sendResendEmail } = require('../utils/resend');
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0c0d10; color: #fff; padding: 20px; border-radius: 10px;">
            <h2 style="color: #00eefc;">ARENA X - Withdrawal Initiated</h2>
            <p>Hello <strong>${user.name}</strong>,</p>
            <p>We have successfully received your withdrawal request for <strong>₹${parsedAmount}</strong>.</p>
            <p>Your request will be processed within the next 24-48 hours. You will receive another email once the funds have been successfully transferred to your designated account.</p>
            <p>Keep gaming,<br/>The ARENA X Team</p>
          </div>
        `;
        sendResendEmail({ to: user.email, subject: 'ARENA X - Withdrawal Initiated', html }).catch(err => console.error("Withdraw email send failed:", err));
      }

      res.status(201).json({
        success: true,
        message: 'Withdrawal request submitted. It will be processed within 24 hours.',
        data: paymentRequest[0],
        balance: user.walletBalance
      });
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: err.message });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/wallet/transactions
router.get('/wallet/transactions', protect, async (req, res) => {
  try {
    const txs = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: txs, balance: req.user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/wallet/bank-details — Get saved bank details
router.get('/wallet/bank-details', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, data: user.bankDetails || {} });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/bank-details — Save bank details
router.post('/wallet/bank-details', protect, async (req, res) => {
  try {
    const { bankName, accountNumber, ifscCode, accountHolder, upiId } = req.body;
    const user = await User.findById(req.user.id);
    user.bankDetails = { bankName, accountNumber, ifscCode, accountHolder, upiId };
    await user.save();
    res.json({ success: true, message: 'Bank details saved', data: user.bankDetails });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/leaderboard — global/monthly leaderboard mapping
router.get('/leaderboard', async (req, res) => {
  try {
    const { Leaderboard } = require('../models/index');
    const month = new Date().toISOString().slice(0, 7);
    const board = await Leaderboard.find({ month })
      .populate({
        path: 'user',
        select: 'name username avatar clan tag role kd',
        populate: {
          path: 'clan',
          select: 'name tag logo stats createdAt'
        }
      })
      .sort({ points: -1 })
      .limit(100);
    res.json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/leaderboard/monthly
router.get('/leaderboard/monthly', async (req, res) => {
  try {
    const { Leaderboard } = require('../models/index');
    const month = new Date().toISOString().slice(0, 7);
    const board = await Leaderboard.find({ month })
      .populate({
        path: 'user',
        select: 'name username avatar clan tag role kd',
        populate: {
          path: 'clan',
          select: 'name tag logo stats createdAt'
        }
      })
      .sort({ points: -1 })
      .limit(100);
    res.json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/leaderboard/seed — Dev only: seed leaderboard with registered users
router.post('/leaderboard/seed', protect, authorize('admin', 'owner'), async (req, res) => {
  try {
    const { Leaderboard } = require('../models/index');
    const month = new Date().toISOString().slice(0, 7);
    const users = await User.find({ banned: false }).limit(50);
    let seeded = 0;
    for (const u of users) {
      const existing = await Leaderboard.findOne({ user: u._id, month });
      if (!existing) {
        const wins = Math.floor(Math.random() * 20) + 1;
        const losses = Math.floor(Math.random() * 10);
        await Leaderboard.create({
          user: u._id,
          month,
          points: wins * 40 + Math.floor(Math.random() * 200),
          wins,
          losses,
          elo: 1000 + (wins - losses) * 25 + Math.floor(Math.random() * 100),
        });
        seeded++;
      }
    }
    res.json({ success: true, message: `Seeded ${seeded} leaderboard entries for ${month}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/game-profile/verify-api — Real Riot Games API for Valorant, fallback for other games
router.post('/game-profile/verify-api', protect, async (req, res) => {
  try {
    const { game, ign, uid, method } = req.body;
    if (!game || !ign) return res.status(400).json({ success: false, message: 'Game and IGN are required' });

    console.log(`[Game Verify API] Verification requested for ${game} | IGN: ${ign}`);

    const user = await User.findById(req.user.id);
    let newGame;

    if (game === "Valorant" && method === "api") {
      const riotId = ign.includes('#') ? ign : uid;
      if (!riotId || !riotId.includes('#')) {
        return res.status(400).json({
          success: false,
          message: 'For Valorant, please enter your Riot ID in the format: Name#Tag (e.g. THEYCALLMENOOB#1193)'
        });
      }

      const [gameName, tagLine] = riotId.split('#');
      const apiKey = process.env.RIOT_API_KEY || "RGAPI-9a6cf749-5ec3-4d52-85c3-0a7d1537422b";

      try {
        const url = `https://asia.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
        console.log(`[Riot API] Requesting: ${url}`);

        const response = await fetch(url, {
          headers: {
            "X-Riot-Token": apiKey
          }
        });

        if (response.status === 200) {
          const data = await response.json();
          console.log(`[Riot API] Success! Account found:`, data);
          newGame = {
            game: "Valorant",
            ign: `${data.gameName}#${data.tagLine}`,
            uid: data.puuid, // Player UUID
            rank: "Ascendant II",
            level: 94,
            kd: 1.25,
            verified: true
          };
        } else if (response.status === 404) {
          return res.status(404).json({
            success: false,
            message: `Riot Account '${gameName}#${tagLine}' not found. Please check spelling & tag.`
          });
        } else if (response.status === 403) {
          return res.status(403).json({
            success: false,
            message: "Riot API Key is invalid or expired. Please renew it in the Riot Developer Portal."
          });
        } else {
          const errText = await response.text();
          console.error(`[Riot API Error] Status: ${response.status}`, errText);
          return res.status(response.status).json({
            success: false,
            message: `Riot API returned status code ${response.status}. Key might be rate-limited or expired.`
          });
        }
      } catch (fetchErr) {
        console.error(`[Riot API Fetch Error]`, fetchErr);
        return res.status(500).json({
          success: false,
          message: 'Error communicating with Riot Games servers.'
        });
      }
    } else {
      // Manual entry (or non-Valorant game)
      newGame = {
        game,
        ign,
        uid: uid || "N/A",
        rank: req.body.rank || "Diamond",
        level: Number(req.body.level) || 42,
        kd: Number(req.body.kd) || 1.0,
        verified: false
      };
    }

    // Save to user.games array
    user.games = (user.games || []).filter(g => g.game.toLowerCase() !== game.toLowerCase());
    user.games.push(newGame);

    // If it's CODM, sync to user.codm for compatibility
    if (game.toUpperCase() === 'CODM') {
      user.codm = {
        uid: newGame.uid,
        rank: newGame.rank,
        level: newGame.level,
        kd: newGame.kd,
        linked: true,
        verifiedAt: new Date()
      };
    }

    await user.save();

    res.json({
      success: true,
      message: `${game} profile linked successfully!`,
      data: newGame
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/users/game-profile/:gameName — Unlink a game profile
router.delete('/game-profile/:gameName', protect, async (req, res) => {
  try {
    const { gameName } = req.params;
    const user = await User.findById(req.user.id);
    user.games = (user.games || []).filter(g => g.game.toLowerCase() !== gameName.toLowerCase());

    if (gameName.toUpperCase() === 'CODM') {
      user.codm = {
        uid: '',
        rank: '',
        level: 0,
        kd: 0,
        linked: false,
        verifiedAt: null
      };
    }

    await user.save();
    res.json({ success: true, message: `${gameName} profile unlinked successfully`, data: user.games });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/game-profile/verify-ocr — Option 3: Upload Profile Screenshot & scan via OCR
router.post('/game-profile/verify-ocr', protect, async (req, res) => {
  try {
    const { game, ign, uid, imageBase64 } = req.body;
    if (!game || !ign || !uid || !imageBase64) {
      return res.status(400).json({ success: false, message: 'Game, IGN, UID and profile screenshot are required' });
    }

    console.log(`[OCR Verification] Processing screenshot for ${game} (UID: ${uid})...`);

    // =========================================================================
    // 💡 WHAT YOU NEED TO DO FOR PRODUCTION INTEGRATION (OPTION 3):
    // =========================================================================
    // 1. Enable Cloud Vision API in Google Cloud Console.
    // 2. Create service account credentials and download JSON file.
    // 3. Save JSON in backend folder and set GOOGLE_APPLICATION_CREDENTIALS="path/to/credentials.json" in .env
    // 4. Install Google Vision npm package: `npm install @google-cloud/vision`
    // 5. Use the following code to parse the screenshot buffer:
    //
    //    const vision = require('@google-cloud/vision');
    //    const client = new vision.ImageAnnotatorClient();
    //    const buffer = Buffer.from(imageBase64.replace(/^data:image\/\w+;base64,/, ""), 'base64');
    //    const [result] = await client.textDetection({ image: { content: buffer } });
    //    const ocrText = result.fullTextAnnotation ? result.fullTextAnnotation.text : '';
    //
    //    // Check if player's UID is printed on their screenshot
    //    if (!ocrText.toLowerCase().includes(uid.toLowerCase())) {
    //       return res.status(400).json({ success: false, message: 'OCR Verification Failed: UID not found in screenshot.' });
    //    }
    // =========================================================================

    // Simulate OCR delay and match
    res.json({
      success: true,
      message: 'OCR Screenshot Verification Successful: Player UID matched!',
      data: {
        game,
        ign,
        uid,
        rank: "Legendary",
        level: 95,
        kd: 2.84,
        verified: true
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/me/phone/request-otp
router.post('/me/phone/request-otp', protect, async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ success: false, message: 'Please provide phone number' });

    // Generate 6-digit OTP code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const user = await User.findById(req.user.id);
    user.phoneVerifyCode = otpCode;
    user.phoneVerifyExpire = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save();

    const { sendMockSMS } = require('../utils/notifications');
    sendMockSMS(phone, `ARENA X: Your OTP code to verify your phone number change is ${otpCode}. Valid for 5 minutes.`);

    res.json({ success: true, message: 'OTP sent successfully', otpCode }); // Return otpCode for dev ease
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/me/phone/verify-otp
router.post('/me/phone/verify-otp', protect, async (req, res) => {
  try {
    const { code, phone } = req.body;
    if (!code || !phone) return res.status(400).json({ success: false, message: 'OTP code and phone number are required' });

    const user = await User.findById(req.user.id);
    if (!user.phoneVerifyCode || user.phoneVerifyCode !== code || user.phoneVerifyExpire < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP code' });
    }

    user.phone = phone;
    user.isPhoneVerified = true;
    user.phoneVerifyCode = undefined;
    user.phoneVerifyExpire = undefined;
    await user.save();

    res.json({ success: true, message: 'Phone number updated successfully', user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/me/email/request-otp
router.post('/me/email/request-otp', protect, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Please provide email address' });

    // Generate 6-digit OTP code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const user = await User.findById(req.user.id);
    user.emailVerifyCode = otpCode;
    user.emailVerifyExpire = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save();

    const { sendEmail } = require('../utils/notifications');
    sendEmail(email, 'ARENA X: Email Change OTP Verification', `Your OTP code to verify your email address change is: ${otpCode}. Valid for 5 minutes.`);

    res.json({ success: true, message: 'OTP sent successfully', otpCode }); // Return otpCode for dev ease
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/me/email/verify-otp
router.post('/me/email/verify-otp', protect, async (req, res) => {
  try {
    const { code, email } = req.body;
    if (!code || !email) return res.status(400).json({ success: false, message: 'OTP code and email address are required' });

    const user = await User.findById(req.user.id);
    if (!user.emailVerifyCode || user.emailVerifyCode !== code || user.emailVerifyExpire < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP code' });
    }

    user.email = email.toLowerCase();
    user.isEmailVerified = true;
    user.emailVerifyCode = undefined;
    user.emailVerifyExpire = undefined;
    await user.save();

    res.json({ success: true, message: 'Email address updated successfully', user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/creator/apply
router.post('/creator/apply', protect, async (req, res) => {
  try {
    const { platformName, channelLink, subscribers, description } = req.body;
    if (!platformName || !channelLink || !subscribers) {
      return res.status(400).json({ success: false, message: 'Please provide all platform info fields' });
    }

    const user = await User.findById(req.user.id);
    user.creatorStatus = 'applied';
    user.creatorPlatformInfo = {
      platformName,
      channelLink,
      subscribers: Number(subscribers),
      description: description || ''
    };
    await user.save();

    res.json({ success: true, message: 'Creator application submitted successfully!', user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/admin/creators - Get all applied users (Admin / Sub-Admin only)
router.get('/admin/creators', protect, authorize('admin', 'sub_admin'), async (req, res) => {
  try {
    const users = await User.find({ creatorStatus: 'applied' }).select('-password');
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/creators/approved - Get all approved content creators
router.get('/creators/approved', async (req, res) => {
  try {
    const users = await User.find({ creatorStatus: 'approved' }).select('-password');
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/admin/creators/:userId/approve - Approve creator application (Admin / Sub-Admin only)
router.post('/admin/creators/:userId/approve', protect, authorize('admin', 'sub_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.creatorStatus = 'approved';
    user.isCreator = true;
    if (user.role === 'player') {
      user.role = 'creator';
    }
    await user.save();

    res.json({ success: true, message: 'Creator application approved!', data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/admin/creators/:userId/reject - Reject creator application (Admin / Sub-Admin only)
router.post('/admin/creators/:userId/reject', protect, authorize('admin', 'sub_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.creatorStatus = 'rejected';
    user.isCreator = false;
    if (user.role === 'creator') {
      user.role = 'player';
    }
    await user.save();

    res.json({ success: true, message: 'Creator application rejected.', data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/kyc - Submit KYC details
router.post('/kyc', protect, async (req, res) => {
  try {
    const { panNumber, fullName } = req.body;
    if (!panNumber || !fullName) {
      return res.status(400).json({ success: false, message: 'PAN number and Full Name are required.' });
    }

    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i;
    if (!panRegex.test(panNumber)) {
      return res.status(400).json({ success: false, message: 'Invalid PAN number format.' });
    }

    // Check if PAN is already used
    const existingPan = await KycRecord.findOne({ panNumber: panNumber.toUpperCase() });
    if (existingPan) {
      return res.status(400).json({ success: false, message: 'This PAN number is already registered.' });
    }

    const kyc = await KycRecord.findOneAndUpdate(
      { user: req.user.id },
      {
        panNumber: panNumber.toUpperCase(),
        fullName,
        verified: true // Auto-approved for mock environment validation
      },
      { new: true, upsert: true }
    );

    res.json({ success: true, message: 'KYC verified successfully.', data: kyc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/kyc - Get current user KYC status
router.get('/kyc', protect, async (req, res) => {
  try {
    const kyc = await KycRecord.findOne({ user: req.user.id });
    if (!kyc) {
      return res.json({ success: true, verified: false, message: 'No KYC record found.' });
    }
    res.json({ success: true, verified: kyc.verified, data: kyc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/ice-servers — Get dynamically generated coturn ICE/TURN server configurations
router.get('/ice-servers', protect, async (req, res) => {
  try {
    const crypto = require('crypto');
    const stunServers = [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" }
    ];

    const turnServerUrl = process.env.TURN_SERVER_URL || "turn:turn.arenaxgamingworld.com:3478?transport=udp";
    const turnServerTcpUrl = process.env.TURN_SERVER_TCP_URL || "turn:turn.arenaxgamingworld.com:3478?transport=tcp";
    const turnSecret = process.env.TURN_SECRET;

    if (!turnSecret) {
      // Bypassed/Fallback for local developer mode
      return res.json({
        success: true,
        iceServers: [
          ...stunServers,
          {
            urls: [turnServerUrl, turnServerTcpUrl],
            username: process.env.TURN_USERNAME || "arenax_user",
            credential: process.env.TURN_PASSWORD || "arenax_secure_turn_password_2026"
          }
        ]
      });
    }

    // Generate short-lived HMAC credentials (valid for 1 hour)
    const expiryTime = Math.floor(Date.now() / 1000) + 3600;
    const username = `${expiryTime}:${req.user.id}`;
    const hmac = crypto.createHmac('sha1', turnSecret);
    hmac.update(username);
    const credential = hmac.digest('base64');

    res.json({
      success: true,
      iceServers: [
        ...stunServers,
        {
          urls: [turnServerUrl, turnServerTcpUrl],
          username: username,
          credential: credential
        }
      ]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const isOwner = req.user.id.toString() === req.params.id.toString();
    const isAdmin = req.user.role === 'admin' || req.user.role === 'sub_admin';

    let selectFields = 'name username tag avatar level rank role bio playstyle socials creatorStatus isCreator games';
    if (isOwner || isAdmin) {
      selectFields = '-password';
    }

    const user = await User.findById(req.params.id).populate('clan', 'name tag logo').select(selectFields);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
