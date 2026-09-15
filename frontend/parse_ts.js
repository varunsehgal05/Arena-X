const fs = require('fs');
try {
    const content = fs.readFileSync('ts_errors.txt', 'utf8');
    const lines = content.split('\n');
    const walletErrors = lines.filter(l => l.toLowerCase().includes('wallet'));
    console.log('Wallet Errors:', walletErrors.join('\n'));
} catch (e) {
    console.log('Error reading ts_errors:', e.message);
}

try {
    console.log('Models Report enum:');
    const report = fs.readFileSync('../backend/models/Report.js', 'utf8');
    const lines = report.split('\n');
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('enum')) {
            console.log(lines[i - 1]);
            console.log(lines[i]);
            console.log(lines[i + 1]);
        }
    }
} catch (e) {
    console.log(e.message);
}
