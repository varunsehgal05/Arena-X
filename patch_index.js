const fs = require('fs');
let code = fs.readFileSync('backend/models/index.js', 'utf8');

code = code.replace(
    "enum: ['Cheating / Hacking', 'Fake Result', 'Toxicity / Harassment', 'Scam / Fraud', 'Impersonation', 'Other']",
    "enum: ['Cheating', 'Fake Result', 'Toxicity', 'Scam', 'Impersonation', 'Other']"
);

fs.writeFileSync('backend/models/index.js', code);
console.log('Patched schema enums');
