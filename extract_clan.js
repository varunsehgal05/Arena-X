const fs = require('fs');
fs.writeFileSync('clan_extracted.txt', fs.readFileSync('backend/models/Clan.js', 'utf8'));
fs.writeFileSync('clan_route_extracted.txt', fs.readFileSync('backend/routes/clans.js', 'utf8'));
