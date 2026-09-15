const fs = require('fs');
const content = fs.readFileSync('frontend/app/wallet/page.tsx', 'utf8').split('\n');
content.forEach((line, i) => {
    if (line.includes('onDepositClick')) {
        for (let j = Math.max(0, i - 15); j <= Math.min(content.length - 1, i + 15); j++) {
            console.log(`Line ${j + 1}: ${content[j]}`);
        }
    }
});
