const fs = require('fs');
let code = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8');

code = code.replace(/<button[^>]*?handleGroupCallInitial[\s\S]*?<\/button>/g, '');
code = code.replace(/<button[^>]*?handleInitialCall[\s\S]*?<\/button>/g, '');
code = code.replace(/<button[^>]*?Join Call[\s\S]*?<\/button>/g, '');

fs.writeFileSync('frontend/app/messages/page.tsx', code);
console.log('Removed call buttons from messages/page.tsx');
