const fs = require('fs');
const content = fs.readFileSync('backend/server.js', 'utf8');
const lines = content.split('\n');
let out = '';
lines.forEach((l, i) => {
    if (l.includes('Too many authentication attempts')) {
        out += lines.slice(Math.max(0, i - 10), i + 10).join('\n') + '\n\n';
    }
});
fs.writeFileSync('check_limit.txt', out);
