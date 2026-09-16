const { execSync } = require('child_process');
const fs = require('fs');

console.log('Testing frontend build...');
try {
    const result = execSync('npm run build', { cwd: 'frontend', encoding: 'utf8', stdio: 'pipe' });
    console.log('FRONTEND BUILD SUCCESS');
} catch (e) {
    fs.writeFileSync('f_err.txt', String(e.stdout) + String(e.stderr));
    console.log('FRONTEND BUILD FAILED. Check f_err.txt');
}

console.log('Testing backend server startup (timeout 3s)...');
try {
    execSync('node server.js', { cwd: 'backend', encoding: 'utf8', stdio: 'pipe', timeout: 3000 });
} catch (e) {
    if (e.code === 'ETIMEDOUT' || String(e).includes('ETIMEDOUT')) {
        console.log('BACKEND SERVER SUCCESS (Stayed alive)');
    } else {
        fs.writeFileSync('b_err.txt', String(e.stdout) + String(e.stderr));
        console.log('BACKEND SERVER FAILED. Check b_err.txt');
    }
}
