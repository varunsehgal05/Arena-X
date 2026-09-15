const fs = require('fs');
let code = fs.readFileSync('frontend/app/tournaments/[id]/page.tsx', 'utf8').split('\n');
let start = code.findIndex(l => l.includes('handleKickTeam(teamId'));
console.log('-- handleKickTeam --');
for (let i = start; i < start + 15; i++) console.log(code[i]);

code = fs.readFileSync('frontend/app/admin/page.tsx', 'utf8').split('\n');
start = code.findIndex(l => l.includes('handleBanToggle(') && l.includes('onClick'));
console.log('\n-- Ban Button Location --');
for (let i = start - 5; i < start + 5; i++) console.log(code[i]);
