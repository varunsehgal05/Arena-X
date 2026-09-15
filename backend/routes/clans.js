const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect, authorize, requireVerification } = require('../middleware/auth');
const Clan = require('../models/Clan');
const User = require('../models/User');
const { invalidateClan } = require('../utils/chatCache');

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
    const clan = await Clan.findById(req.params.id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    res.json({ success: true, data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans — create (requires verification later)
router.post('/', protect, requireVerification, async (req, res) => {
  try {
    const { name, tag, description, region } = req.body;

    // Check if user already leads a clan
    const userLeadingClan = await Clan.findOne({ leader: req.user.id });
    if (userLeadingClan) {
      return res.status(400).json({ success: false, message: 'You are already leading a clan. You can only lead 1 clan.' });
    }

    const existing = await Clan.findOne({ $or: [{ name }, { tag }] });
    if (existing) return res.status(400).json({ success: false, message: 'Clan name or tag already taken' });
    const clan = await Clan.create({ name, tag, description, region, owner: req.user.id, leader: req.user.id, members: [{ user: req.user.id, role: 'leader' }], status: 'pending' });
    // Update user role
    await User.findByIdAndUpdate(req.user.id, { clan: clan._id, role: 'clan_leader' });
    res.status(201).json({ success: true, data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/join
router.post('/:id/join', protect, requireVerification, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Clan not found' });
    }
    if (req.user.clanLeaveCooldownUntil && new Date(req.user.clanLeaveCooldownUntil) > new Date()) {
      const remainingHours = Math.ceil((new Date(req.user.clanLeaveCooldownUntil).getTime() - Date.now()) / (3600 * 1000));
      return res.status(400).json({ success: false, message: `You cannot join a clan for 24 hours after voluntarily leaving a clan. Cooldown remaining: ~${remainingHours} hours.` });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    if (req.user.banned) return res.status(403).json({ success: false, message: 'Banned users cannot join clans' });
    if (!clan.recruiting) return res.status(400).json({ success: false, message: 'Clan is not recruiting' });
    if (clan.members.length >= clan.maxMembers) return res.status(400).json({ success: false, message: 'Clan is full' });
    const memberIds = (clan.members || []).map((m) => m.toString());
    const userId = req.user._id?.toString() || req.user.id?.toString();
    if (memberIds.includes(userId)) return res.status(400).json({ success: false, message: 'You are already in this clan' });
    clan.members.push(userId);
    clan.auditLogs.push({
      action: 'join',
      actor: userId,
      actorName: req.user.name || req.user.username,
      details: 'Joined the clan'
    });
    await clan.save();
    await User.findByIdAndUpdate(userId, { clan: clan._id });
    await invalidateClan(clan._id);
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
      await invalidateClan(clan._id);
      return res.json({ success: true, message: 'You were the last member. Clan disbanded successfully.' });
    }

    // Normal member leaving
    clan.members = memberIds.filter((m) => m !== userId);
    clan.viceLeaders = (clan.viceLeaders || []).filter((v) => v.toString() !== userId);
    clan.lineups.forEach(l => {
      l.players = l.players.filter(p => p.toString() !== userId);
    });
    clan.auditLogs.push({
      action: 'leave',
      actor: userId,
      actorName: req.user.name || req.user.username,
      details: 'Voluntarily left the clan (24h join cooldown applied)'
    });
    await clan.save();

    await User.findByIdAndUpdate(userId, {
      clan: null,
      role: 'player',
      clanLeaveCooldownUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });
    await invalidateClan(clan._id);
    res.json({ success: true, message: 'Successfully left the clan. Note: A 24-hour join cooldown applies for voluntary leaves.' });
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

    const isLeader = clan.leader.toString() === req.user.id;
    const isVice = (clan.viceLeaders || []).map(v => v.toString()).includes(req.user.id);
    if (!isLeader && !isVice) {
      return res.status(403).json({ success: false, message: 'Not authorized: Only the clan leader or vice-leader can kick members' });
    }

    const { userId } = req.params;
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot kick yourself' });
    }
    if (clan.leader.toString() === userId) {
      return res.status(400).json({ success: false, message: 'Cannot kick the clan leader' });
    }
    if (isVice && (clan.viceLeaders || []).map(v => v.toString()).includes(userId)) {
      return res.status(400).json({ success: false, message: 'Vice-leaders cannot kick other vice-leaders' });
    }

    const memberIds = (clan.members || []).map((m) => m.toString());
    if (!memberIds.includes(userId)) {
      return res.status(400).json({ success: false, message: 'User is not a member of this clan' });
    }

    clan.members = memberIds.filter((m) => m !== userId);
    clan.viceLeaders = (clan.viceLeaders || []).filter((v) => v.toString() !== userId);
    clan.lineups.forEach(l => {
      l.players = l.players.filter(p => p.toString() !== userId);
    });

    const targetUser = await User.findById(userId);
    clan.auditLogs.push({
      action: 'kick',
      actor: req.user.id,
      actorName: req.user.name || req.user.username,
      target: userId,
      targetName: targetUser ? (targetUser.name || targetUser.username) : 'Member',
      details: 'Kicked from clan (no 24h cooldown applied)'
    });
    await clan.save();

    await User.findByIdAndUpdate(userId, {
      clan: null,
      role: 'player',
      clanLeaveCooldownUntil: null // No 1-day ban/lock when kicked
    });
    await invalidateClan(clan._id);

    res.json({ success: true, message: 'Member kicked successfully. No 24-hour join cooldown is applied to kicked members.', data: clan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/lineups — Create or update a lineup (Leader or Vice-Leader only)
router.post('/:id/lineups', protect, async (req, res) => {
  try {
    const { name, players } = req.body;
    if (!name || !players || !Array.isArray(players)) {
      return res.status(400).json({ success: false, message: 'Please provide lineup name and player IDs array' });
    }

    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    const isLeader = clan.leader.toString() === req.user.id;
    const isVice = (clan.viceLeaders || []).map(v => v.toString()).includes(req.user.id);
    if (!isLeader && !isVice) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage lineups' });
    }

    const memberIds = (clan.members || []).map(m => m.toString());
    const valid = players.every(p => memberIds.includes(p));
    if (!valid) {
      return res.status(400).json({ success: false, message: 'All lineup players must be members of the clan' });
    }

    const idx = clan.lineups.findIndex(l => l.name.toLowerCase() === name.toLowerCase());
    if (idx > -1) {
      if (clan.lineups[idx].lockedForTournament) {
        return res.status(400).json({ success: false, message: 'Cannot update lineup: Lineup is locked because it is actively participating in a tournament' });
      }
      clan.lineups[idx].players = players;
    } else {
      clan.lineups.push({ name, players });
      clan.auditLogs.push({
        action: 'lineup_create',
        actor: req.user.id,
        actorName: req.user.name || req.user.username,
        details: `Created lineup "${name}" with ${players.length} players`
      });
    }

    await clan.save();
    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/clans/:id/lineups/:lineupId/rename — Rename a lineup (Leader only)
router.put('/:id/lineups/:lineupId/rename', protect, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a valid new lineup name' });
    }
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    if (clan.leader.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the clan leader can rename lineups' });
    }
    const lineup = clan.lineups.id(req.params.lineupId);
    if (!lineup) return res.status(404).json({ success: false, message: 'Lineup not found' });
    if (lineup.lockedForTournament) {
      return res.status(400).json({ success: false, message: 'Cannot rename lineup: Lineup is locked because it is actively participating in a tournament' });
    }
    const oldName = lineup.name;
    lineup.name = name.trim();
    clan.auditLogs.push({
      action: 'lineup_rename',
      actor: req.user.id,
      actorName: req.user.name || req.user.username,
      details: `Renamed lineup from "${oldName}" to "${lineup.name}"`
    });
    await clan.save();
    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');
    res.json({ success: true, message: 'Lineup renamed successfully', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/lineups/:lineupId/players — Add player to lineup (Leader or Vice)
router.post('/:id/lineups/:lineupId/players', protect, async (req, res) => {
  try {
    const { userId } = req.body;
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    const isLeader = clan.leader.toString() === req.user.id;
    const isVice = (clan.viceLeaders || []).map(v => v.toString()).includes(req.user.id);
    if (!isLeader && !isVice) return res.status(403).json({ success: false, message: 'Only leader or vice-leader can manage lineup players' });
    const lineup = clan.lineups.id(req.params.lineupId);
    if (!lineup) return res.status(404).json({ success: false, message: 'Lineup not found' });
    if (lineup.lockedForTournament) {
      return res.status(400).json({ success: false, message: 'Cannot modify lineup: Lineup is locked because it is in an active tournament' });
    }
    const memberIds = (clan.members || []).map(m => m.toString());
    if (!memberIds.includes(userId)) return res.status(400).json({ success: false, message: 'Player must be a clan member' });
    if (!lineup.players.map(p => p.toString()).includes(userId)) {
      lineup.players.push(userId);
      const targetUser = await User.findById(userId);
      clan.auditLogs.push({
        action: 'lineup_add_player',
        actor: req.user.id,
        actorName: req.user.name || req.user.username,
        target: userId,
        targetName: targetUser ? targetUser.name : 'Player',
        details: `Added player to lineup "${lineup.name}"`
      });
      await clan.save();
    }
    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/clans/:id/lineups/:lineupId/players/:userId — Remove player from lineup (Leader or Vice)
router.delete('/:id/lineups/:lineupId/players/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    const isLeader = clan.leader.toString() === req.user.id;
    const isVice = (clan.viceLeaders || []).map(v => v.toString()).includes(req.user.id);
    if (!isLeader && !isVice) return res.status(403).json({ success: false, message: 'Only leader or vice-leader can manage lineup players' });
    const lineup = clan.lineups.id(req.params.lineupId);
    if (!lineup) return res.status(404).json({ success: false, message: 'Lineup not found' });
    if (lineup.lockedForTournament) {
      return res.status(400).json({ success: false, message: 'Cannot modify lineup: Lineup is locked because it is in an active tournament' });
    }
    lineup.players = lineup.players.filter(p => p.toString() !== userId);
    const targetUser = await User.findById(userId);
    clan.auditLogs.push({
      action: 'lineup_remove_player',
      actor: req.user.id,
      actorName: req.user.name || req.user.username,
      target: userId,
      targetName: targetUser ? targetUser.name : 'Player',
      details: `Removed player from lineup "${lineup.name}"`
    });
    await clan.save();
    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/clans/:id/lineups/:lineupId — Delete a lineup (Leader or Vice-Leader only)
router.delete('/:id/lineups/:lineupId', protect, async (req, res) => {
  try {
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    const isLeader = clan.leader.toString() === req.user.id;
    const isVice = (clan.viceLeaders || []).map(v => v.toString()).includes(req.user.id);
    if (!isLeader && !isVice) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage lineups' });
    }

    const lineup = clan.lineups.id(req.params.lineupId);
    if (lineup && lineup.lockedForTournament) {
      return res.status(400).json({ success: false, message: 'Cannot remove lineup: Lineup is locked because it is in an active tournament' });
    }

    clan.lineups = clan.lineups.filter(l => l._id.toString() !== req.params.lineupId);
    await clan.save();

    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');

    res.json({ success: true, message: 'Lineup removed successfully', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/delegate-vice — Promote a member to Vice-Leader (Leader only, max 2)
router.post('/:id/delegate-vice', protect, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid user ID to promote' });
    }

    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    if (clan.leader.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the clan leader can delegate vice-leaders' });
    }

    if ((clan.viceLeaders || []).length >= 2) {
      return res.status(400).json({ success: false, message: 'Only 2 vice-leaders can be appointed per clan.' });
    }

    const memberIds = (clan.members || []).map(m => m.toString());
    if (!memberIds.includes(userId)) {
      return res.status(400).json({ success: false, message: 'User is not a member of this clan' });
    }

    if (clan.leader.toString() === userId) {
      return res.status(400).json({ success: false, message: 'Leader cannot be delegated as vice-leader' });
    }

    const vices = (clan.viceLeaders || []).map(v => v.toString());
    if (vices.includes(userId)) {
      return res.status(400).json({ success: false, message: 'User is already a vice-leader' });
    }

    clan.viceLeaders.push(userId);
    const targetUser = await User.findById(userId);
    clan.auditLogs.push({
      action: 'role_change',
      actor: req.user.id,
      actorName: req.user.name || req.user.username,
      target: userId,
      targetName: targetUser ? (targetUser.name || targetUser.username) : 'Member',
      details: 'Promoted to Vice-Leader'
    });
    await clan.save();

    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');

    res.json({ success: true, message: 'Vice-leader delegated successfully (2/2 max)', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/clans/:id/revoke-vice — Revoke Vice-Leader status (Leader only)
router.post('/:id/revoke-vice', protect, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid user ID to revoke' });
    }

    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    if (clan.leader.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the clan leader can revoke vice-leaders' });
    }

    const vices = (clan.viceLeaders || []).map(v => v.toString());
    if (!vices.includes(userId)) {
      return res.status(400).json({ success: false, message: 'User is not a vice-leader' });
    }

    clan.viceLeaders = vices.filter(v => v !== userId);
    const targetUser = await User.findById(userId);
    clan.auditLogs.push({
      action: 'role_change',
      actor: req.user.id,
      actorName: req.user.name || req.user.username,
      target: userId,
      targetName: targetUser ? (targetUser.name || targetUser.username) : 'Member',
      details: 'Revoked Vice-Leader status'
    });
    await clan.save();

    const updated = await Clan.findById(clan._id)
      .populate('leader members viceLeaders', 'name username avatar codm.rank stats')
      .populate('lineups.players', 'name username avatar codm.rank stats');

    res.json({ success: true, message: 'Vice-leader status revoked successfully', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/clans/:id/audit-logs
router.get('/:id/audit-logs', protect, async (req, res) => {
  try {
    const clan = await Clan.findById(req.params.id).select('auditLogs leader viceLeaders members');
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });
    const isMember = (clan.members || []).map(m => m.toString()).includes(req.user.id);
    if (!isMember) return res.status(403).json({ success: false, message: 'Only clan members can view audit logs' });
    res.json({ success: true, data: (clan.auditLogs || []).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/clans/:id — Delete/Disband a clan (Leader or Admin only)
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Invalid Clan ID or Clan not found' });
    }

    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    // Enforce leader or admin roles check
    const isLeader = clan.leader.toString() === req.user.id;
    const isAdmin = ['admin', 'sub_admin'].includes(req.user.role);

    if (!isLeader && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to disband/delete this clan. Only the clan leader or admins can delete clans.' });
    }

    // Clear clan reference for all members
    await User.updateMany({ clan: clan._id }, { clan: null, role: 'player' });

    // Delete the clan document
    await Clan.findByIdAndDelete(clan._id);
    await invalidateClan(clan._id);

    res.json({ success: true, message: 'Clan has been successfully deleted/disbanded' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
