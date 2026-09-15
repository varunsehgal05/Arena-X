const fs = require('fs');
const content = fs.readFileSync('frontend/app/tournaments/[id]/page.tsx', 'utf8').split('\n');

const pi = content.findIndex(l => l.includes('team.players.map'));
if (pi !== -1) {
    console.log('--- PLAYERS ARRAY MAP ---');
    for (let i = Math.max(0, pi - 5); i < pi + 15; i++) console.log(content[i]);
}

const ki = content.findIndex(l => l.includes('handleKickTeam(team'));
if (ki !== -1) {
    console.log('\n--- KICK TEAM BUTTON ---');
    for (let i = Math.max(0, ki - 5); i < ki + 15; i++) console.log(content[i]);
}
