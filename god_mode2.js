const fs = require('fs');
let code = fs.readFileSync('backend/routes/admin.js', 'utf8');

const newRoute = `
// @desc    Force-remove a player from a tournament team
// @route   DELETE /api/admin/tournaments/:id/teams/:teamId/players/:playerId
// @access  Private/Admin
router.delete('/tournaments/:id/teams/:teamId/players/:playerId', adminOnly, async (req, res, next) => {
  try {
    const Team = require('../models/Team');
    const team = await Team.findById(req.params.teamId);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    team.players = team.players.filter(p => p.user.toString() !== req.params.playerId && p.toString() !== req.params.playerId);
    await team.save();

    await logAdminAction(req.user._id, 'FORCE_REMOVE_PLAYER', 'Team', team._id, \`Removed Player \${req.params.playerId} from Team \${team._id}\`);

    res.json({ success: true, message: 'Player successfully removed from team' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
`;

code = code.replace(/module\.exports\s*=\s*router;\s*$/, newRoute);
fs.writeFileSync('backend/routes/admin.js', code);
console.log('God mode route 1b injected.');
