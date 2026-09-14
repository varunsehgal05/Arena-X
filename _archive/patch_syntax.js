const fs = require('fs');
let c = fs.readFileSync('frontend/app/auth/page.tsx', 'utf8');
c = c.replace(/\\\'none\\\' : \\\'block\\\'/g, "'none' : 'block'");
c = c.replace('onChange={e=>setRegForm(prev => ({...prev, username: e.target.value})))}', 'onChange={e=>setRegForm(prev => ({...prev, username: e.target.value}))}');
fs.writeFileSync('frontend/app/auth/page.tsx', c);
console.log('PATCHED');
