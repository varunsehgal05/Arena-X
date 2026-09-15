const fs = require('fs');
const lines = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8').split('\n');
lines.forEach((l, i) => {
    if (l.includes('inviteGroupModalOpen')) {
        console.log('--- LINE ' + i + ' ---');
        console.log(lines.slice(Math.max(0, i - 5), i + 20).join('\n'));
    }
});
