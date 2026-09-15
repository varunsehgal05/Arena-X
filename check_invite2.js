const fs = require('fs');
const lines = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8').split('\n');
let out = '';
lines.forEach((l, i) => {
    if (l.includes('inviteSearch') || l.includes('inviteGroupSuccess')) {
        out += i + ': ' + l.trim() + '\n';
    }
});
fs.writeFileSync('check_invite.txt', out);
