const fs = require('fs');

let userJs = fs.readFileSync('backend/models/User.js', 'utf8');
if (!userJs.includes('tournamentsWon')) {
    userJs = userJs.replace(
        /stats: \{[\s\S]*?mmr: \{ type: Number, default: 1000 \},\n    \},/,
        `stats: {
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      tournaments: { type: Number, default: 0 },
      tournamentsWon: { type: Number, default: 0 },
      top5Finishes: { type: Number, default: 0 },
      earnings: { type: Number, default: 0 },
      matchesPlayed: { type: Number, default: 0 },
      mmr: { type: Number, default: 1000 },
    },`
    );
    fs.writeFileSync('backend/models/User.js', userJs);
    console.log('Patched User Schema stats properties');
} else {
    console.log('Already patched User Schema');
}
