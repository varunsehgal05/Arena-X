const fs = require('fs');

let page = fs.readFileSync('frontend/app/messages/page.tsx', 'utf8');

// Strip the call state variables to prevent them from doing anything
page = page.replace(/const \[callState[\s\S]*?setCallSpeaker\(true\);/g, '// Call UI Deprecated for Launch');

// Strip channel bindings for calls
page = page.replace(/\/\/ 1:1 Calling Events[\s\S]*?\/\/ Group Calling Events/g, '// 1:1 Calling Disabled\n      // Group Calling Events');
page = page.replace(/\/\/ Group Calling Events[\s\S]*?\/\/ Chat Events/g, '// Group Calling Disabled\n      // Chat Events');

// Strip standard call icons rendering in topbar (usually Phone and Video lucide icons)
page = page.replace(/<button[^>]*onClick=\{\(\) => startCall\('voice'\)\}[^>]*>[\s\S]*?<\/button>/g, '');
page = page.replace(/<button[^>]*onClick=\{\(\) => startCall\('video'\)\}[^>]*>[\s\S]*?<\/button>/g, '');
page = page.replace(/<button[^>]*onClick=\{\(\) => startGroupCall\('video'\)\}[^>]*>[\s\S]*?<\/button>/g, '');

// If there's an active call modal UI mapped to callState
page = page.replace(/callState !== "idle" && \([\s\S]*?<\/[Aa]udio>/g, 'false && ( <div />');

fs.writeFileSync('frontend/app/messages/page.tsx', page);
console.log('Stripped Call UI');
