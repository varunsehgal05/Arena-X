const fs = require('fs');
let content = fs.readFileSync('backend/routes/admin.js', 'utf8');

const routes = `
// @desc Get System Config
router.get('/config', adminOnly, async (req, res) => {
  const config = await require('../models/SystemConfig').findOne() || await require('../models/SystemConfig').create({});
  res.json({ success: true, data: config });
});

// @desc Update System Config
router.patch('/config', ownerOnly, async (req, res) => {
  let config = await require('../models/SystemConfig').findOne();
  if (!config) config = await require('../models/SystemConfig').create({});
  if (req.body.depositsPaused !== undefined) config.depositsPaused = req.body.depositsPaused;
  if (req.body.entryFeesPaused !== undefined) config.entryFeesPaused = req.body.entryFeesPaused;
  await config.save();
  res.json({ success: true, data: config });
});
`;

if (!content.includes('/config')) {
    content = content.replace('module.exports = router;', routes + '\nmodule.exports = router;');
    fs.writeFileSync('backend/routes/admin.js', content);
    console.log('Patched Admin Routes!');
}
