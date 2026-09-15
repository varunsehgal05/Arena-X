const fs = require('fs');
const glob = require('glob'); // Not available by default, use fs to manually scan
const files = [
    'backend/routes/admin.js', 'backend/routes/users.js',
    'backend/routes/tournaments.js', 'backend/routes/auth.js',
    'backend/utils/moderator.js'
];
files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8').split('\n');
    content.forEach((line, i) => {
        if (line.includes('db.query')) {
            console.log(`\n=== ${file} : Line ${i + 1} ===`);
            for (let j = Math.max(0, i - 4); j <= Math.min(content.length - 1, i + 4); j++) {
                console.log(`${j + 1}: ${content[j]}`);
            }
        }
    });
});
