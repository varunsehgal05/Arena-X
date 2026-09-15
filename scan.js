const fs = require('fs');
const code = fs.readFileSync('backend/models/Clan.js', 'utf8');
const lines = code.split('\n');
console.log('CLAN MODEL:', lines.find(l => l.includes('owner:')));
const route = fs.readFileSync('backend/routes/clans.js', 'utf8');
const routeLines = route.split('\n');
const start = routeLines.findIndex(l => l.includes("router.post('/',"));
console.log('ROUTE:');
for (let i = start; i < start + 20; i++) console.log(routeLines[i]);
