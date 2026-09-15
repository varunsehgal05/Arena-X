const fs = require('fs');
fs.unlinkSync('backend/models/SystemConfig.js');

const sc = `const mongoose = require('mongoose');
const SystemConfigSchema = new mongoose.Schema({
  depositsPaused: { type: Boolean, default: false },
  entryFeesPaused: { type: Boolean, default: false },
}, { timestamps: true });
module.exports = mongoose.model('SystemConfig', SystemConfigSchema);`;
fs.writeFileSync('backend/models/SystemConfig.js', sc, { encoding: 'utf8' });

console.log('Repaired SystemConfig.js encoding permanently.');
