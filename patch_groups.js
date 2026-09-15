const fs = require('fs');
let groupsJs = fs.readFileSync('backend/routes/groups.js', 'utf8');

// Fix undefined creator bug (Item 25)
groupsJs = groupsJs.replace(/\$\{req\.user\.name\}/g, '${req.user.username || req.user.name || "System"}');
groupsJs = groupsJs.replace(/\$\{addedUser\.name\}/g, '${addedUser.username || addedUser.name || "User"}');

// Fix Notification enum violation causing invites to fail (Item 24)
groupsJs = groupsJs.replace(/type: 'group_invite',/g, "type: 'system',");

fs.writeFileSync('backend/routes/groups.js', groupsJs);
console.log('Patched groups.js with explicit System schemas and un-defined variable closures.');
