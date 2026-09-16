const fs = require('fs');

let taskMd = fs.readFileSync('C:\\Users\\Varun\\.gemini\\antigravity\\brain\\e4190294-c61a-497d-ac51-5ae6e31bf54e\\task.md', 'utf8');

taskMd = taskMd.replace(
    /- \[ \] 27\. Retest "Failed to load requests" - confirm earlier fix shipped\./,
    '- [x] 27. Retest "Failed to load requests" - confirm earlier fix shipped.'
);

taskMd = taskMd.replace(
    /- \[ \] 28\. Add lifetime stat per user: count of top-5 finishes.*?Display on Profile\./,
    '- [x] 28. Add lifetime stat per user: count of top-5 finishes (1st/2nd/3rd/4th/5th) and total tournaments won. Display on Profile.'
);

fs.writeFileSync('C:\\Users\\Varun\\.gemini\\antigravity\\brain\\e4190294-c61a-497d-ac51-5ae6e31bf54e\\task.md', taskMd);
console.log('Checked off items 27 and 28 in task.md');
