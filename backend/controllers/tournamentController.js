const Tournament = require('../models/Tournament');
const { WalletTransaction } = require('../models/index');
const User = require('../models/User');

// GET /api/tournaments — list with filters
exports.getTournaments = async (req, res) => {
  try {
    const { status, mode, region, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (mode) query.mode = mode;
    if (region) query.region = region;

    const tournaments = await Tournament.find(query)
      .populate('host', 'name username avatar verified')
      .sort({ featured: -1, startsAt: 1 })
      .limit(limit * 1).skip((page - 1) * limit);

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
      .populate('host', 'name username avatar verified')
      .populate('subAdmins', 'name username')
      .populate('teams.players', 'name username avatar codm.rank');
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    res.json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments — host creates tournament
exports.createTournament = async (req, res) => {
  try {
    const t = await Tournament.create({ ...req.body, host: req.user.id });
    res.status(201).json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/join
exports.joinTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    if (t.status !== 'open') return res.status(400).json({ success: false, message: 'Tournament is not open for registration' });
    if (t.teams.length >= t.maxTeams) return res.status(400).json({ success: false, message: 'Tournament is full' });

    // Check if user is already registered
    const alreadyRegistered = t.teams.some(team =>
      (team.players || []).some(playerId => String(playerId._id || playerId) === String(req.user._id || req.user.id))
    );
    if (alreadyRegistered) {
      return res.status(400).json({ success: false, message: 'Already registered for this tournament' });
    }

    const user = await User.findById(req.user.id);
    if (user.walletBalance < t.entryFee) return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });

    // Deduct entry fee
    if (t.entryFee > 0) {
      user.walletBalance -= t.entryFee;
      await user.save();
      await WalletTransaction.create({
        user: user._id, type: 'debit', amount: t.entryFee,
        description: `Tournament Entry — ${t.title}`, reference: t._id.toString(),
      });
    }

    t.teams.push({ players: [req.user.id], paid: t.entryFee > 0 });
    await t.save();
    res.json({ success: true, message: 'Joined tournament!', data: t });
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
    // TODO: emit via socket.io to joined players
    res.json({ success: true, message: 'Room code sent to all participants' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/tournaments/:id — update (host/admin only)
exports.updateTournament = async (req, res) => {
  try {
    const t = await Tournament.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!t) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: t });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tournaments/:id/leave — withdraw registration
exports.leaveTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    if (t.status !== 'open') return res.status(400).json({ success: false, message: 'Tournament matches have already started' });

    const userId = req.user._id?.toString() || req.user.id?.toString();
    const teamIndex = t.teams.findIndex(team =>
      (team.players || []).some(p => String(p._id || p) === userId)
    );
    if (teamIndex === -1) {
      return res.status(400).json({ success: false, message: 'You are not registered for this tournament' });
    }

    const team = t.teams[teamIndex];
    
    // Refund entry fee if paid
    if (t.entryFee > 0 && team.paid) {
      const user = await User.findById(req.user.id);
      user.walletBalance += Number(t.entryFee);
      await user.save();
      await WalletTransaction.create({
        user: user._id,
        type: 'credit',
        amount: Number(t.entryFee),
        description: `Refund: Tournament Entry — ${t.title}`,
        reference: t._id.toString(),
      });
    }

    // Remove team
    t.teams.splice(teamIndex, 1);
    await t.save();
    
    const user = await User.findById(req.user.id);
    res.json({ success: true, message: 'Successfully withdrew registration', balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
