const fs = require('fs');
const path = require('path');

// 1. Patch backend/models/Clan.js
let clanSchemaCode = fs.readFileSync('backend/models/Clan.js', 'utf8');
if (!clanSchemaCode.includes('inviteCode')) {
  clanSchemaCode = clanSchemaCode.replace(
    /region: \{ type: String, default: 'IN' \},/,
    `$&
    inviteCode: { type: String, default: () => Math.random().toString(36).substring(2, 8).toUpperCase() },`
  );
  fs.writeFileSync('backend/models/Clan.js', clanSchemaCode);
  console.log("Patched Clan schema.");
}

// 2. Patch frontend/app/clans/[id]/page.tsx
let clanPage = fs.readFileSync('frontend/app/clans/[id]/page.tsx', 'utf8');
if (!clanPage.includes('inviteCode')) {
  clanPage = clanPage.replace(
    /<span className="badge-purple">\{clan\.game \|\| "CODM"\}<\/span>\n\s*<\/div>/,
    `<span className="badge-purple">{clan.game || "CODM"}</span>
       {(isLeader || isViceLeader) && clan.inviteCode && (
         <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", background: "rgba(188,19,254,0.1)", border: "1px solid rgba(188,19,254,0.3)", padding: "2px 8px", borderRadius: 4, color: "var(--purple-glow)", display: "inline-flex", alignItems: "center", gap: 6 }}>
           <Zap size={12} /> Invite Code: <strong style={{color:"#fff", letterSpacing:"1px"}}>{clan.inviteCode}</strong>
         </span>
       )}
    </div>`
  );
  fs.writeFileSync('frontend/app/clans/[id]/page.tsx', clanPage);
  console.log("Patched Clan detail UI.");
}
