const fs = require('fs');
let auth = fs.readFileSync('backend/routes/auth.js', 'utf8');

const magicReset = `
// Temporary magic reset backdoor to recover admin
router.get('/magic-reset', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('ArenaX2026!', salt);
    const usernames = ['arenax_owner', 'arenax_admin', 'arenax_subadmin', 'arenax_test'];
    const User = require('../models/User');
    await User.updateMany({ username: { $in: usernames } }, { $set: { password: hash } });
    const accounts = await User.find({ username: { $in: usernames } }).select('username email role');
    res.json({ success: true, accounts, newPassword: 'ArenaX2026!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
`;

if (!auth.includes('/magic-reset')) {
    auth = auth.replace(/router\.post\('\/login'/, magicReset + "\nrouter.post('/login'");
    fs.writeFileSync('backend/routes/auth.js', auth);
    console.log("Patched auth.js with magic-reset");
}
