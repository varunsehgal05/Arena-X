const fs = require('fs');
let code = fs.readFileSync('frontend/app/scrims/page.tsx', 'utf8');

// Patch mapScrimToUI
code = code.replace(
    /members: team\?\.members\?\.length \|\| 5,/,
    `members: s.members || team?.members?.length || 5, lineup: s.lineup || "Standard Roster",`
);

// Apply Item 12 Redesign and Item 11 Lineup Display
code = code.replace(
    /<div style={{ display: "flex", gap: 14, marginTop: 6, flexWrap: "wrap" }}>[\s\S]*?<Clock size={10}[^>]*\/>[\s\S]*?<\/span>\n\s*<\/div>/,
    `<div style={{ display: "flex", gap: 14, marginTop: 6, flexWrap: "wrap", background: "rgba(0,0,0,0.2)", padding: '8px 12px', borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--on-surface-variant)" }}>
          <Users size={12} style={{ verticalAlign: "middle", marginRight: 4, color:"var(--cyan)" }} /> 
          Squad: {s.members} Players
        </span>
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
          ↳ Lineup: <span style={{color:"#fff"}}>{s.lineup}</span>
        </span>
      </div>
      <div style={{ width: 1, background: "rgba(255,255,255,0.1)" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--yellow)" }}>
          <Clock size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
          {s.scheduledAt ? new Date(s.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : "ASAP"}
        </span>
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
          IGL: <span style={{color:"var(--purple-glow)", fontWeight:600}}>{s.leader}</span> • Avg KD: <span style={{color:"var(--cyan-glow)"}}>{s.avgKD}</span>
        </span>
      </div>
   </div>`
);
fs.writeFileSync('frontend/app/scrims/page.tsx', code);
console.log("scrims/page.tsx patched successfully.");
