const fs = require('fs');
['dashboard', 'admin', 'requests'].forEach(page => {
    const content = fs.readFileSync(`frontend/app/${page}/page.tsx`, 'utf8');
    console.log(`${page} layout wrapper:`);
    console.log(content.match(/<div className="([^"]+)"/)?.[1]);
});
