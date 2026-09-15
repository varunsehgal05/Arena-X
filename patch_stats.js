const fs = require('fs');
let profile = fs.readFileSync('frontend/app/profile/page.tsx', 'utf8');

if (!profile.includes('TOP 5 FINISHES')) {
    profile = profile.replace(
        /\{ label: "WIN RATE", value: `\$\{winRate\}%`, color: "var\(--cyan-glow\)" \},/,
        `{ label: "WIN RATE", value: \`\${winRate}%\`, color: "var(--cyan-glow)" },
            { label: "TOURNAMENTS WON", value: user.stats?.tournamentsWon || 0, color: "#10b981" },
            { label: "TOP 5 FINISHES", value: user.stats?.top5Finishes || 0, color: "#f59e0b" },`
    );
    fs.writeFileSync('frontend/app/profile/page.tsx', profile);
    console.log('Patched Profile Stats Grid');
}
