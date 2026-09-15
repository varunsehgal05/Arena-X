const fs = require('fs');
const glob = require('glob'); // Note: Arena-X might not have glob, but we can do a simple manual list
const pages = ['admin', 'dashboard', 'messages', 'profile', 'settings', 'wallet', 'tournaments/host', 'tournaments/create'];

pages.forEach(p => {
    const path = `frontend/app/${p}/page.tsx`;
    if (fs.existsSync(path)) {
        let content = fs.readFileSync(path, 'utf8');
        let changed = false;
        if (content.includes('className="dashboard-layout"')) {
            content = content.replace(/className="dashboard-layout"/g, 'className="app-wrapper"');
            changed = true;
        }
        if (content.includes('className="dashboard-main"')) {
            content = content.replace(/className="dashboard-main"/g, 'className="arena-main"');
            changed = true;
        }
        if (changed) {
            fs.writeFileSync(path, content);
            console.log('Fixed:', path);
        }
    }
});
