const fs = require('fs');
let c = fs.readFileSync('backend/models/User.js', 'utf8');
c = c.replace(/userSchema\.pre\('save', async function \(next\) {([\s\S]*?)next\(\);\n}\);/g, 'userSchema.pre(\'save\', async function () {\n  if (!this.isModified(\'password\')) return;\n  this.password = await bcrypt.hash(this.password, 12);\n});');
fs.writeFileSync('backend/models/User.js', c);
console.log('HOOK INJECTED, c includes next: ', c.includes('next'));
