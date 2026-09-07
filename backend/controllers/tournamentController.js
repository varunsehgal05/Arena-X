const mongoose = require('mongoose');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const { WalletTransaction, CommentaryBooking } = require('../models/index');
const User = require('../models/User');

// GET /api/tournaments — list with filters
exports.getTournaments = async (req, res) => {
  try {
    const { status, mode, region, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (mode) query.mode = mode;
    if (region) query.region = region;
    if (req.query.host) query.host = req.query.host;

    let tournaments = await Tournament.find(query)
      .select('-roomId -roomPassword')
      .populate('host', 'name username avatar verified')
      .sort({ featured: -1, startsAt: 1 })
      .limit(limit * 1).skip((page - 1) * limit);

    // Dynamic Lifecycle Filter
    const now = new Date();
    tournaments = await Promise.all(tournaments.map(async (t) => {
      if (t.status === 'open' || t.status === 'live') {
        const boundary = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours after start
        if (t.startsAt < boundary) {
          t.status = 'completed';
          await t.save().catch(() => { }); // silent progressive update
        } else if (t.startsAt < now && t.status === 'open') {
          t.status = 'live';
          await t.save().catch(() => { });
        }
      }
      return t;
    }));

    const total = await Tournament.countDocuments(query);
    res.json({ success: true, count: tournaments.length, total, data: tournaments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/tournaments/:id
exports.getTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id)
      .select('-roomId -roomPassword')
      .populate('host', 'name username avatar verified')
      .populate('subAdmins', 'name username')
      .populate('teams.team', 'name logo')
      .populate('teams.players', 'name username avatar kd verified rank clan region');
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    res.json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments — host creates tournament
exports.createTournament = async (req, res) => {
  try {
    const isAdmin = ['admin', 'owner'].includes(req.user.role?.toLowerCase());
    const t = await Tournament.create({
      ...req.body,
      host: req.user.id,
      status: isAdmin ? 'open' : 'pending'
    });
    if (!isAdmin) {
      try {
        const { sendResendEmail } = require('../utils/resend');
        sendResendEmail({
          to: process.env.SMTP_USER || 'varunsehgal05@gmail.com',
          subject: 'URGENT: New Escrow Tournament Verification Pending',
          html: '<div style="font-family: Arial, sans-serif; padding: 20px; background: #0b0e14; color: #fff;"><h2 style="color: #00f0ff;">New Tournament Escrow Request</h2><p><strong>Tournament:</strong> ' + t.title + '</p><p><strong>Prize Pool:</strong> ₹' + t.prizePool + '</p><p><strong>UTR:</strong> ' + t.paymentUtr + '</p><br/><p>Please log in to your Admin Dashboard to verify the screenshot and approve the tournament.</p></div>'
        }).catch(err => console.error("Escrow notification failed:", err));
      } catch (emailErr) {
        console.error("Soft fail email dispatch", emailErr);
      }
    }

    res.status(201).json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/join
exports.joinTournament = async (req, res) => {
  let session = null;
  try {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch (sessionErr) {
      session = null;
    }

    try {
      const t = session
        ? await Tournament.findById(req.params.id).session(session)
        : await Tournament.findById(req.params.id);
      if (!t) {
        if (session) {
          await session.abortTransaction();
          session.endSession();
        }
        return res.status(404).json({ success: false, message: 'Tournament not found' });
      }
      if (t.status !== 'open') throw new Error('Tournament is not open for registration');
      const registeredCount = t.teams ? t.teams.length : 0;
      if (registeredCount >= t.maxTeams) throw new Error('Tournament is full');

      // Check if user is already registered
      const alreadyRegistered = t.teams.some(team =>
        (team.players || []).some(playerId => String(playerId._id || playerId) === String(req.user._id || req.user.id))
      );
      if (alreadyRegistered) {
        throw new Error('Already registered for this tournament');
      }

      const user = session
        ? await User.findById(req.user.id).session(session)
        : await User.findById(req.user.id);
      if (!user.isEmailVerified || !user.isPhoneVerified) {
        return res.status(403).json({ success: false, message: 'You must verify both your email and phone number in your profile before joining tournaments' });
      }
      if (user.walletBalance < t.entryFee) throw new Error('Insufficient wallet balance');

      // Deduct entry fee atomically
      if (t.entryFee > 0) {
        const updateQuery = { _id: req.user.id, walletBalance: { $gte: t.entryFee } };
        const updateDoc = { $inc: { walletBalance: -t.entryFee } };
        const updateOptions = session ? { new: true, runValidators: true, session } : { new: true, runValidators: true };

        const updatedUser = await User.findOneAndUpdate(updateQuery, updateDoc, updateOptions);
        if (!updatedUser) {
          throw new Error('Insufficient wallet balance');
        }

        const txDoc = {
          user: user._id, type: 'debit', amount: t.entryFee,
          description: `Tournament Entry — ${t.title}`, reference: t._id.toString(),
        };
        if (session) {
          await WalletTransaction.create([txDoc], { session });
        } else {
          await WalletTransaction.create(txDoc);
        }
      }

      const { clanId, lineupId, players } = req.body || {};
      let teamPlayers = [req.user.id];
      let clanRef = null;
      let lineupRef = null;

      if (clanId && lineupId) {
        const Clan = require('../models/Clan');
        const clanDoc = session ? await Clan.findById(clanId).session(session) : await Clan.findById(clanId);
        if (clanDoc) {
          const lineupDoc = clanDoc.lineups.id(lineupId);
          if (lineupDoc) {
            clanRef = clanDoc._id;
            lineupRef = lineupDoc._id;
            if (lineupDoc.players && lineupDoc.players.length > 0) {
              teamPlayers = lineupDoc.players.map(p => p.toString());
            }
            lineupDoc.lockedForTournament = true;
            if (session) await clanDoc.save({ session }); else await clanDoc.save();
          }
        }
      } else if (players && Array.isArray(players) && players.length > 0) {
        teamPlayers = players;
      }

      t.teams.push({ team: clanRef, lineupId: lineupRef, players: teamPlayers, paid: t.entryFee > 0 });
      if (session) {
        await t.save({ session });
      } else {
        await t.save();
      }

      if (session) {
        await session.commitTransaction();
        session.endSession();
      }
      res.json({ success: true, message: 'Joined tournament!', data: t });
    } catch (err) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: err.message });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/room-code — admin sends room code
exports.sendRoomCode = async (req, res) => {
  try {
    const { roomId, roomPassword } = req.body;
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Not found' });
    if (t.host.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'sub_admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    t.roomId = roomId;
    t.roomPassword = roomPassword;
    t.roomSentAt = new Date();
    await t.save();

    // Emit via Pusher to joined players
    const { trigger } = require('../utils/pusher');
    if (t.teams) {
      t.teams.forEach(team => {
        if (team.players) {
          team.players.forEach(playerId => {
            trigger(`private-user-${playerId.toString()}`, 'roomCodeReceived', {
              tournamentId: t._id,
              roomId: t.roomId,
              roomPassword: t.roomPassword,
              title: t.title
            });
          });
        }
      });
    }

    res.json({ success: true, message: 'Room code sent to all participants' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/tournaments/:id — update (host/admin only)
exports.updateTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });

    // Verify ownership/role
    const isHost = t.host.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin' || req.user.role === 'sub_admin';
    if (!isHost && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this tournament' });
    }

    // Require 2FA verification if updating tournament status to completed and host/admin has 2FA enabled
    if (req.body.status === 'completed') {
      if (req.user.twoFactorEnabled) {
        const { twoFactorCode } = req.body;
        if (!twoFactorCode) {
          return res.status(400).json({ success: false, require2FA: true, message: '2FA verification code is required to complete the tournament' });
        }
        if (req.user.twoFactorCode !== twoFactorCode || req.user.twoFactorExpire < Date.now()) {
          return res.status(400).json({ success: false, message: 'Invalid or expired 2FA code' });
        }
        // Clear code after use
        req.user.twoFactorCode = undefined;
        req.user.twoFactorExpire = undefined;
        await req.user.save();
      }
    }

    // Safe updates filtering
    const allowed = ['title', 'description', 'game', 'status', 'startsAt', 'endsAt', 'prizePool', 'maxTeams', 'mode', 'region'];
    allowed.forEach(k => { if (req.body[k] !== undefined) t[k] = req.body[k]; });

    await t.save();

    if (t.status === 'completed' || t.status === 'cancelled') {
      const Clan = require('../models/Clan');
      for (const team of t.teams) {
        if (team.team && team.lineupId) {
          const clanDoc = await Clan.findById(team.team).catch(() => null);
          if (clanDoc) {
            const lineupDoc = clanDoc.lineups.id(team.lineupId);
            if (lineupDoc) {
              lineupDoc.lockedForTournament = false;
              await clanDoc.save().catch(() => null);
            }
          }
        }
      }
    }

    res.json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/leave — withdraw registration
exports.leaveTournament = async (req, res) => {
  let session = null;
  try {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch (sessionErr) {
      session = null;
    }

    try {
      const t = session
        ? await Tournament.findById(req.params.id).session(session)
        : await Tournament.findById(req.params.id);
      if (!t) {
        if (session) {
          await session.abortTransaction();
          session.endSession();
        }
        return res.status(404).json({ success: false, message: 'Tournament not found' });
      }
      if (t.status !== 'open') throw new Error('Tournament matches have already started');

      const userId = req.user._id?.toString() || req.user.id?.toString();
      const teamIndex = t.teams.findIndex(team =>
        (team.players || []).some(p => String(p._id || p) === userId)
      );
      if (teamIndex === -1) {
        throw new Error('You are not registered for this tournament');
      }

      const team = t.teams[teamIndex];

      // Refund entry fee if paid
      if (t.entryFee > 0 && team.paid) {
        const user = session
          ? await User.findById(req.user.id).session(session)
          : await User.findById(req.user.id);
        user.walletBalance += Number(t.entryFee);

        if (session) {
          await user.save({ session });
        } else {
          await user.save();
        }

        const txDoc = {
          user: user._id,
          type: 'credit',
          amount: Number(t.entryFee),
          description: `Refund: Tournament Entry — ${t.title}`,
          reference: t._id.toString(),
        };

        if (session) {
          await WalletTransaction.create([txDoc], { session });
        } else {
          await WalletTransaction.create(txDoc);
        }
      }

      // Unlock lineup if applicable
      if (team.team && team.lineupId) {
        const Clan = require('../models/Clan');
        const clanDoc = session ? await Clan.findById(team.team).session(session) : await Clan.findById(team.team);
        if (clanDoc) {
          const lineupDoc = clanDoc.lineups.id(team.lineupId);
          if (lineupDoc) {
            lineupDoc.lockedForTournament = false;
            if (session) await clanDoc.save({ session }); else await clanDoc.save();
          }
        }
      }

      // Remove team
      t.teams.splice(teamIndex, 1);
      if (session) {
        await t.save({ session });
      } else {
        await t.save();
      }

      if (session) {
        await session.commitTransaction();
        session.endSession();
      }

      const user = await User.findById(req.user.id);
      res.json({ success: true, message: 'Successfully withdrew registration', balance: user.walletBalance });
    } catch (err) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(400).json({ success: false, message: err.message });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/book-commentary - Book content creator for commentary (Host only)
exports.bookCommentary = async (req, res) => {
  try {
    const { creatorId, bookingFee = 0, notes = '' } = req.body;
    if (!creatorId) {
      return res.status(400).json({ success: false, message: 'Please provide a content creator ID' });
    }

    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });

    // Verify req.user is host or admin
    if (t.host.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'sub_admin') {
      return res.status(403).json({ success: false, message: 'Only the tournament host or admin can book commentary' });
    }

    // Verify creator is a creator
    const creatorUser = await User.findById(creatorId);
    if (!creatorUser || !creatorUser.isCreator) {
      return res.status(400).json({ success: false, message: 'Target user is not an approved content creator' });
    }

    // Check if booking already exists
    const existing = await CommentaryBooking.findOne({ tournament: t._id, creator: creatorId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already booked or invited this content creator' });
    }

    const booking = await CommentaryBooking.create({
      tournament: t._id,
      creator: creatorId,
      host: req.user.id,
      bookingFee: Number(bookingFee),
      notes
    });

    res.status(201).json({ success: true, message: 'Commentary booking invitation sent!', data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/tournaments/:id/commentary-bookings - Get all bookings for a tournament
exports.getCommentaryBookings = async (req, res) => {
  try {
    const bookings = await CommentaryBooking.find({ tournament: req.params.id })
      .populate('creator', 'name username avatar creatorPlatformInfo')
      .populate('host', 'name username avatar')
      .populate('tournament', 'title startsAt prizePool');
    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/tournaments/creator/my-bookings - Get bookings for the logged-in creator
exports.getMyCommentaryBookings = async (req, res) => {
  try {
    const bookings = await CommentaryBooking.find({ creator: req.user.id })
      .populate('host', 'name username avatar')
      .populate('tournament', 'title startsAt prizePool');
    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/commentary-bookings/:bookingId/accept - Accept booking (Creator only)
exports.acceptCommentaryBooking = async (req, res) => {
  try {
    const booking = await CommentaryBooking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    if (booking.creator.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized: You are not the booked creator' });
    }

    booking.status = 'accepted';
    await booking.save();

    res.json({ success: true, message: 'Booking accepted successfully', data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/commentary-bookings/:bookingId/reject - Reject booking (Creator only)
exports.rejectCommentaryBooking = async (req, res) => {
  try {
    const booking = await CommentaryBooking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    if (booking.creator.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized: You are not the booked creator' });
    }

    booking.status = 'rejected';
    await booking.save();

    res.json({ success: true, message: 'Booking rejected successfully', data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/kick/:teamId - Host Control: Kick Team
exports.kickTeam = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    if (t.host.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'sub_admin') {
      return res.status(403).json({ success: false, message: 'Only hosts and admins can kick a team' });
    }
    const teamIndex = t.teams.findIndex(team => String(team._id) === req.params.teamId || String(team.team) === req.params.teamId);
    if (teamIndex === -1) return res.status(404).json({ success: false, message: 'Team not found in bracket' });

    // Reverse lineup locks and wallet deductions natively here later
    t.teams.splice(teamIndex, 1);
    await t.save();
    res.json({ success: true, message: 'Team successfully kicked from the tournament', data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/ban/:userId - Host Control: Ban Player
exports.banPlayer = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    if (t.host.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'sub_admin') {
      return res.status(403).json({ success: false, message: 'Only hosts and admins can authorize tournament bans' });
    }

    if (!t.bannedUsers) t.bannedUsers = [];
    if (!t.bannedUsers.includes(req.params.userId)) {
      t.bannedUsers.push(req.params.userId);
    }
    await t.save();
    res.json({ success: true, message: 'Player banned from this tournament permanently.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/tournaments/:id/teams/swap - Host Control: Change Seeding
exports.swapTeams = async (req, res) => {
  try {
    const { index1, index2 } = req.body;
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    if (t.host.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'sub_admin') {
      return res.status(403).json({ success: false, message: 'Only hosts and admins can reorder brackets' });
    }
    if (index1 < 0 || index2 < 0 || index1 >= t.teams.length || index2 >= t.teams.length) {
      return res.status(400).json({ success: false, message: 'Invalid team indices for bracket generation' });
    }

    const temp = t.teams[index1];
    t.teams[index1] = t.teams[index2];
    t.teams[index2] = temp;
    await t.save();

    res.json({ success: true, message: 'Bracket seeding successfully updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
