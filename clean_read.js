const fs = require('fs');
const code = fs.readFileSync('backend/models/Clan.js', 'utf8').split('\n');
const i = code.findIndex(l => l.includes('owner:'));
fs.writeFileSync('owner_lines.txt', code.slice(i, i + 10).map(x => x.trim().slice(0, 35)).join(' | '));

const rCode = fs.readFileSync('backend/routes/clans.js', 'utf8').split('\n');
const r = rCode.findIndex(l => l.includes("router.post('/',"));
fs.writeFileSync('route_lines.txt', rCode.slice(r, r + 20).map(x => x.trim().slice(0, 35)).join(' | '));
