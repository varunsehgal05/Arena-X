const express = require('express');
const router = express.Router();
const { protect, authorize, requireVerification, optionalProtect } = require('../middleware/auth');
const {
  getTournaments,
  getTournament,
  createTournament,
  joinTournament,
  sendRoomCode,
  updateTournament,
  leaveTournament,
  bookCommentary,
  getCommentaryBookings,
  getMyCommentaryBookings,
  acceptCommentaryBooking,
  rejectCommentaryBooking,
  kickTeam,
  banPlayer,
  swapTeams
} = require('../controllers/tournamentController');

router.get('/', optionalProtect, getTournaments);
router.get('/creator/my-bookings', protect, getMyCommentaryBookings);
router.get('/:id', optionalProtect, getTournament);
router.post('/', protect, authorize('user', 'sub-admin', 'sub_admin', 'admin', 'owner'), createTournament);
router.post('/:id/join', protect, requireVerification, joinTournament);
router.post('/:id/leave', protect, leaveTournament);
router.post('/:id/room-code', protect, sendRoomCode);
router.patch('/:id', protect, authorize('user', 'sub-admin', 'sub_admin', 'admin', 'owner'), updateTournament);

router.post('/:id/kick/:teamId', protect, kickTeam);
router.post('/:id/ban/:userId', protect, banPlayer);
router.patch('/:id/teams/swap', protect, swapTeams);

// @desc    Cancel/Remove Tournament
// @route   DELETE /api/tournaments/:id/cancel
// @access  Private/Host/Admin
router.delete('/:id/cancel', protect, authorize('user', 'sub-admin', 'sub_admin', 'admin', 'owner'), async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Reason for cancellation is required.' });

    const Tournament = require('../models/Tournament');
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ success: false, message: 'Tournament not found' });

    const isHost = tournament.host.toString() === req.user.id;
    const isAdmin = ['admin', 'sub_admin', 'sub-admin', 'owner'].includes(req.user.role.toLowerCase());
    
    if (!isHost && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this tournament.' });
    }

    if (!isAdmin) {
      // 24-hr check for host
      const timeDiff = new Date(tournament.startTime).getTime() - new Date().getTime();
      const hoursLeft = timeDiff / (1000 * 60 * 60);
      if (hoursLeft < 24 && tournament.status === 'open') {
        return res.status(400).json({ success: false, message: 'Host cannot delete a tournament less than 24 hours before start.' });
      }
    }

    // Refund logic (simplified standard ledger)
    // Here we just mark as cancelled.
    tournament.status = 'cancelled';
    tournament.cancelReason = reason;
    await tournament.save();

    // Increment user cancelled stats if Host
    const User = require('../models/User');
    await User.findByIdAndUpdate(tournament.host, { $inc: { 'stats.cancelledTournaments': 1 } });

    res.status(200).json({ success: true, message: 'Tournament cancelled.' });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/book-commentary', protect, bookCommentary);
router.get('/:id/commentary-bookings', protect, getCommentaryBookings);
router.post('/commentary-bookings/:bookingId/accept', protect, acceptCommentaryBooking);
router.post('/commentary-bookings/:bookingId/reject', protect, rejectCommentaryBooking);

// @desc    Set secure lobby details
// @route   POST /api/tournaments/:id/lobby
// @access  Private/Host/Admin
router.post('/:id/lobby', protect, async (req, res, next) => {
  try {
    const { roomId, roomPassword } = req.body;
    if (!roomId) {
      return res.status(400).json({ success: false, message: 'Room ID is required.' });
    }

    const Tournament = require('../models/Tournament');
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) {
      return res.status(404).json({ success: false, message: 'Tournament not found' });
    }

    const isHost = tournament.host.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin' || req.user.role === 'sub_admin';
    if (!isHost && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only the host or an administrator can update lobby details.' });
    }

    const crypto = require('crypto');
    const ALGORITHM = 'aes-256-gcm';
    const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'arenax_encryption_key_32_bytes_long_change_me!';
    const getSecretKey = () => {
      if (ENCRYPTION_KEY.length === 64 && /^[0-9a-fA-F]+$/.test(ENCRYPTION_KEY)) {
        return Buffer.from(ENCRYPTION_KEY, 'hex');
      }
      return Buffer.from(ENCRYPTION_KEY.padEnd(32, 'x').slice(0, 32), 'utf8');
    };

    const encrypt = (text) => {
      if (!text) return '';
      const iv = crypto.randomBytes(12);
      const key = getSecretKey();
      const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      const authTag = cipher.getAuthTag().toString('hex');
      return `${iv.toString('hex')}:${authTag}:${encrypted}`;
    };

    const encryptedRoomId = encrypt(roomId);
    const encryptedPassword = roomPassword ? encrypt(roomPassword) : null;

    tournament.roomId = encryptedRoomId;
    tournament.roomPassword = encryptedPassword;
    tournament.roomSentAt = new Date();
    await tournament.save();

    const db = require('../utils/db');
    try {
      await db.query(
        'UPDATE tournaments SET "roomId" = $2, "roomPassword" = $3, "roomSentAt" = NOW() WHERE id = $1',
        [req.params.id, encryptedRoomId, encryptedPassword]
      );
    } catch (pgErr) {
      console.warn("PostgreSQL lobby update failed:", pgErr.message);
    }

    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { tournamentId: req.params.id, purpose: 'lobby_access' },
      process.env.JWT_SECRET || 'lobby_super_secret_key_change_me',
      { expiresIn: '10m' }
    );

    const accessLink = `/api/v1/tournaments/${req.params.id}/lobby`;

    res.json({
      success: true,
      message: 'Lobby details updated successfully.',
      accessLink,
      token,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Retrieve secure lobby details using signed token
// @route   GET /api/tournaments/:id/lobby
// @access  Private
router.get('/:id/lobby', protect, async (req, res, next) => {
  try {
    const token = req.headers['x-lobby-token'];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Access token is required.' });
    }

    const jwt = require('jsonwebtoken');
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET || 'lobby_super_secret_key_change_me');
    } catch (verifyErr) {
      return res.status(401).json({ success: false, message: 'Invalid or expired lobby access token.' });
    }

    if (payload.tournamentId !== req.params.id || payload.purpose !== 'lobby_access') {
      return res.status(401).json({ success: false, message: 'Invalid token purpose or mismatched tournament.' });
    }

    const Tournament = require('../models/Tournament');
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament || !tournament.roomId) {
      return res.status(404).json({ success: false, message: 'Lobby details are not set yet or tournament not found.' });
    }

    const FIFTEEN_MINS = 15 * 60 * 1000;
    const isWithin15Mins = tournament.startsAt && (Date.now() >= (new Date(tournament.startsAt).getTime() - FIFTEEN_MINS));
    const isSentByAdmin = !!tournament.roomSentAt;

    if (!isWithin15Mins && !isSentByAdmin) {
      return res.status(403).json({ success: false, message: 'Room details will be available 15 minutes before the tournament starts.' });
    }

    const crypto = require('crypto');
    const ALGORITHM = 'aes-256-gcm';
    const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'arenax_encryption_key_32_bytes_long_change_me!';
    const getSecretKey = () => {
      if (ENCRYPTION_KEY.length === 64 && /^[0-9a-fA-F]+$/.test(ENCRYPTION_KEY)) {
        return Buffer.from(ENCRYPTION_KEY, 'hex');
      }
      return Buffer.from(ENCRYPTION_KEY.padEnd(32, 'x').slice(0, 32), 'utf8');
    };

    const decrypt = (encryptedText) => {
      if (!encryptedText) return '';
      try {
        const parts = encryptedText.split(':');
        if (parts.length !== 3) return '';
        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encrypted = parts[2];
        const key = getSecretKey();
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
      } catch (err) {
        console.error("Field decryption failed:", err);
        return '';
      }
    };

    const decryptedRoomId = decrypt(tournament.roomId);
    const decryptedPassword = tournament.roomPassword ? decrypt(tournament.roomPassword) : null;

    console.log(`[LOBBY ACCESS] Tournament ${req.params.id} ("${tournament.title}") room details fetched using valid token.`);

    res.json({
      success: true,
      roomId: decryptedRoomId,
      roomPassword: decryptedPassword,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Submit score/screenshot result
// @route   POST /api/tournaments/:id/result
// @access  Private
router.post('/:id/result', protect, async (req, res, next) => {
  try {
    const { score, screenshot } = req.body;
    if (!score || !screenshot) {
      return res.status(400).json({ success: false, message: 'Both score details and proof screenshot are required.' });
    }

    const Tournament = require('../models/Tournament');
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ success: false, message: 'Tournament not found' });

    tournament.results = {
      score,
      screenshot,
      submittedBy: req.user.id,
      submittedAt: new Date()
    };
    await tournament.save();

    res.json({ success: true, message: 'Match score and proof screenshot submitted successfully.', data: tournament.results });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
