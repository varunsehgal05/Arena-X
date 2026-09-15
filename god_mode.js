const fs = require('fs');
let code = fs.readFileSync('backend/routes/admin.js', 'utf8');

const newRoutes = `

// ==========================================
// GOD MODE / ADMIN OVERRIDES
// ==========================================

// @desc    Update any user's ELO/stats directly
// @route   PUT /api/admin/users/:id/stats
// @access  Private/Admin
router.put('/users/:id/stats', adminOnly, async (req, res, next) => {
  try {
    const { rank, elo, matchesPlayed, matchesWon, matchesLost, rankPoints } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (rank !== undefined) user.codm.rank = rank;
    if (elo !== undefined) user.codm.elo = elo;
    if (matchesPlayed !== undefined) user.stats.matchesPlayed = matchesPlayed;
    if (matchesWon !== undefined) user.stats.matchesWon = matchesWon;
    if (matchesLost !== undefined) user.stats.matchesLost = matchesLost;
    if (rankPoints !== undefined) user.stats.rankPoints = rankPoints;

    await user.save();
    await logAdminAction(req.user._id, 'EDIT_USER_STATS', 'User', user._id, \`Updated ELO to \${elo}, matches to \${matchesPlayed}\`);

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// @desc    Force-remove a team from a tournament
// @route   DELETE /api/admin/tournaments/:id/teams/:teamId
// @access  Private/Admin
router.delete('/tournaments/:id/teams/:teamId', adminOnly, async (req, res, next) => {
  try {
    const Tournament = require('../models/Tournament');
    const Team = require('../models/Team');
    
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ success: false, message: 'Tournament not found' });

    const team = await Team.findById(req.params.teamId);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    // Remove from tournament
    tournament.teams = tournament.teams.filter(t => t.team.toString() !== req.params.teamId);
    await tournament.save();

    // Remove from team
    team.tournaments = team.tournaments.filter(t => t.toString() !== req.params.id);
    await team.save();

    await logAdminAction(req.user._id, 'FORCE_REMOVE_TEAM', 'Tournament', tournament._id, \`Removed Team \${team.name} (\${team._id})\`);

    res.json({ success: true, message: 'Team successfully removed from tournament' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
`;

code = code.replace(/module\.exports\s*=\s*router;\s*$/, newRoutes);
fs.writeFileSync('backend/routes/admin.js', code);
console.log('God mode routes injected.');
