const fs = require('fs');
const lines = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8').split('\n');
lines.forEach((l, i) => {
    if (l.includes('inviteSearch') || l.includes('inviteGroupSuccess')) {
        console.log(i + ': ' + l.trim());
    }
});
