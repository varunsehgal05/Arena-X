const fs = require('fs');
const content = fs.readFileSync('backend/routes/admin.js', 'utf8').split('\n');
const start = content.findIndex(line => line.includes('router.post(\'/users/:id/ban\''));
for (let j = start; j <= start + 30; j++) {
    console.log(`${j + 1}: ${content[j]}`);
}
