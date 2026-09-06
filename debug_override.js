const fs = require('fs');
let c = fs.readFileSync('backend/controllers/authController.js', 'utf8');
c = c.replace(/next\(err\);/g, 'return res.status(500).json({ success: false, message: \"OVERRIDE: \" + err.message, stack: err.stack });');
fs.writeFileSync('backend/controllers/authController.js', c);
console.log('HOOK INJECTED');
