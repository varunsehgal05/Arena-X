const fs = require('fs');

console.log('-- Clan Schema --');
const clanCode = fs.readFileSync('backend/models/Clan.js', 'utf8');
const ownerMatch = clanCode.match(/owner:[\s\S]*?},/g);
if (ownerMatch) console.log(ownerMatch[0]);

console.log('\n-- Clan Route --');
const routeCode = fs.readFileSync('backend/routes/clans.js', 'utf8');
const postMatch = routeCode.match(/router\.post\('\/',[\s\S]*?}\);/g);
if (postMatch) console.log(postMatch[0]);
