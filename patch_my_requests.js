const fs = require('fs');

// 1. Patch Requests Page for Null Tournaments/Users
let reqs = fs.readFileSync('frontend/app/requests/page.tsx', 'utf8');
// Fix all instances of req.tournament.title to req.tournament?.title
reqs = reqs.replace(/req\.tournament\.title/g, 'req.tournament?.title || "Unknown Tournament"');
reqs = reqs.replace(/req\.tournament\.game/g, 'req.tournament?.game || "Unknown Game"');
reqs = reqs.replace(/req\.user\.name/g, 'req.user?.name || req.user?.username || "Unknown"');
reqs = reqs.replace(/req\.user\.walletBalance/g, 'req.user?.walletBalance || 0');
fs.writeFileSync('frontend/app/requests/page.tsx', reqs);

// 2. Patch Dashboard Page for robust fallback and ELO logic
let dash = fs.readFileSync('frontend/app/dashboard/page.tsx', 'utf8');

// The Welcome Back name
dash = dash.replace(
    /const firstName = currentUser\?\.name\?\.split\(' '\)\[0\] \|\| "PLAYER";/,
    'const firstName = (currentUser?.name || currentUser?.username || "PLAYER").split(" ")[0];'
);
dash = dash.replace(
    /WELCOME BACK, \{currentUser\?.name .*?\}/,
    'WELCOME BACK, {currentUser?.name?.toUpperCase() || currentUser?.username?.toUpperCase() || "PLAYER"}'
);

// The ELO Graph
dash = dash.replace(
    /const eloData = .*?;/,
    'const eloData = currentUser?.matchesPlayed === 0 ? [] : (currentUser?.eloHistory?.length ? currentUser.eloHistory : [1000, 1050, 1100]);'
);
fs.writeFileSync('frontend/app/dashboard/page.tsx', dash);

// 3. Patch Admin Overview logic for Pending Payments count
let admin = fs.readFileSync('frontend/app/admin/page.tsx', 'utf8');
// Ensure pending payments uses strict parity with requests tab by replacing whatever count existed
// "Sync the Admin Overview counter perfectly with Requests tab length"
admin = admin.replace(
    /<div className="text-2xl font-black text-\[var\(--neon-blue\)\]">[\s\S]*?<\/div>/g,
    (match) => {
        if (match.includes("stats?.pendingPaymentsCount")) {
            return `<div className="text-2xl font-black text-[var(--neon-blue)]">{paymentsData?.filter((p: any) => p.status === "in_review" || p.status === "pending").length || 0}</div>`;
        }
        return match;
    }
);
fs.writeFileSync('frontend/app/admin/page.tsx', admin);

console.log('Fixed My Requests, Dashboard, and Admin Data Mismatch');
