const fs = require('fs');
const lines = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8').split('\n');
let out = '';
lines.forEach((l, i) => {
    if (l.includes('inviteGroupModalOpen')) {
        out += '--- LINE ' + i + ' ---\n';
        out += lines.slice(Math.max(0, i - 5), i + 30).join('\n') + '\n\n';
    }
});
fs.writeFileSync('modal.txt', out);
