const fs = require('fs');
let str = fs.readFileSync('backend/models/index.js', 'utf8');
// Strip any null bytes and replacement chars
str = str.replace(/\0/g, '');
str = str.replace(//g, '');
    // Remove any existing SystemConfig export to avoid duplication
    str = str.replace(/module\.exports\.SystemConfig\s*=\s*require\('\.\/SystemConfig'\);?/g, '');
// Re-append cleanly
str += "\nmodule.exports.SystemConfig = require('./SystemConfig');\n";
fs.writeFileSync('backend/models/index.js', str);
console.log('Fixed index.js encoding!');
