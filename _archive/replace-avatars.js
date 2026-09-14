const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            if (!file.includes('node_modules') && !file.includes('.next')) {
                results = results.concat(walk(file));
            }
        } else {
            if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk(path.join(__dirname, 'frontend'));
files.push(path.join(__dirname, 'backend', 'routes', 'auth.js'));
files.push(path.join(__dirname, 'backend', 'routes', 'recruitment.js'));

let replacedCount = 0;

files.forEach(file => {
    if (!fs.existsSync(file)) return;
    let content = fs.readFileSync(file, 'utf8');
    
    // Replace anything like: https://ui-avatars.com/api/?name=${...}&background=...
    // The name could be a string or a template variable.
    // The URL ends at the quote (` or " or ')
    
    // Simpler replace:
    // Match: `https://ui-avatars.com/api/?name=` followed by anything up to the closing quote (`, ', or ")
    // We will just capture everything up to `&` and construct a dicebear URL
    
    const regex = /https:\/\/ui-avatars\.com\/api\/\?name=([^&`"']+)(?:&[^`"']*)?/g;
    
    if (regex.test(content)) {
        content = content.replace(regex, 'https://api.dicebear.com/7.x/initials/svg?seed=$1');
        fs.writeFileSync(file, content, 'utf8');
        replacedCount++;
        console.log('Replaced in:', file);
    }
});

console.log('Total files updated:', replacedCount);
