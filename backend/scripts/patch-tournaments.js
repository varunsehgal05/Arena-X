const fs = require('fs');
let code = fs.readFileSync('controllers/tournamentController.js', 'utf8');

if (!code.includes("const Team = require('../models/Team');")) {
    code = code.replace("const Tournament = require('../models/Tournament');", "const Tournament = require('../models/Tournament');\nconst Team = require('../models/Team');");
}

code = code.replace(
    /\.populate\('teams\.players', 'name username avatar codm\.rank'\);/,
    ".populate('host', 'name username avatar verified');"
);
code = code.replace(
    /if \(!t\) return res\.status\(404\)\.json\(\{ success: false, message: 'Tournament not found' \}\);\n\s*res\.json\(\{ success: true, data: t \}\);/,
    `if (!t) return res.status(404).json({ success: false, message: 'Tournament not found' });
    const teams = await Team.find({ tournament: t._id }).populate('players.user', 'username avatar');
    const tObj = t.toObject();
    tObj.teams = teams;
    res.json({ success: true, data: tObj });`
);

code = code.replace(/if \(t\.teams\.length >= t\.maxTeams\) throw new Error\('Tournament is full'\);/g, "const registeredCount = await Team.countDocuments({ tournament: t._id });\n      if (registeredCount >= t.maxTeams) throw new Error('Tournament is full');");

code = code.replace(
    /const alreadyRegistered = t\.teams\.some\([\s\S]*?if \(alreadyRegistered\) \{\n\s*throw new Error\('Already registered for this tournament'\);\n\s*\}/m,
    "const existingTeam = await Team.findOne({ tournament: t._id, 'players.user': req.user.id });\n      if (existingTeam) throw new Error('Already registered for this tournament');"
);

code = code.replace(
    /t\.teams\.push\(\{ team: clanRef, lineupId: lineupRef, players: teamPlayers, paid: t\.entryFee > 0 \}\);\n\s*if \(session\) \{\n\s*await t\.save\(\{ session \}\);\n\s*\} else \{\n\s*await t\.save\(\);\n\s*\}/m,
    `const teamDoc = [{
        tournament: t._id,
        captain: req.user.id,
        name: clanRef ? "Clan Team" : (req.body.teamName || 'Solo Team'),
        players: teamPlayers.map(id => ({ user: id, ign: 'Player' })),
        paid: t.entryFee > 0
      }];
      if (session) {
        await Team.create(teamDoc, { session });
      } else {
        await Team.create(teamDoc);
      }`
);

fs.writeFileSync('controllers/tournamentController.js', code);
console.log("Patched tournament controller!");
