const fs = require('fs');
let code = fs.readFileSync('backend/routes/admin.js', 'utf8');

const newRoute = `
// @desc    Force-delete a clan
// @route   DELETE /api/admin/clans/:id
// @access  Private/Admin
router.delete('/clans/:id', adminOnly, async (req, res, next) => {
  try {
    const Clan = require('../models/Clan');
    const clan = await Clan.findById(req.params.id);
    if (!clan) return res.status(404).json({ success: false, message: 'Clan not found' });

    await User.updateMany({ clan: clan._id }, { clan: null, role: 'player' });
    await Clan.findByIdAndDelete(clan._id);

    await logAdminAction(req.user._id, 'FORCE_DELETE_CLAN', 'Clan', clan._id, \`Deleted Clan \${clan.name}\`);

    res.json({ success: true, message: 'Clan successfully deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
`;

code = code.replace(/module\.exports\s*=\s*router;\s*$/, newRoute);
fs.writeFileSync('backend/routes/admin.js', code);
console.log('God mode route 1d injected.');
