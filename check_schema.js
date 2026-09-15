const fs = require('fs');
console.log(fs.readFileSync('backend/models/Tournament.js', 'utf8').substring(0, 1000));
