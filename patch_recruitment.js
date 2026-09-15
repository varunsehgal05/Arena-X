const fs = require('fs');
let code = fs.readFileSync('frontend/app/recruitment/page.tsx', 'utf8');

// Item 16: Add validation bounds on K/D Ratio and Wins
if (!code.includes('form.kd < 0 || form.kd > 15')) {
    code = code.replace(
        /if \(!form\.kd \|\| !form\.wins\).*?return;\s*}/,
        `if (!form.kd || !form.wins) { triggerToast("K/D Ratio and Wins are required."); return; }
    if (Number(form.kd) < 0 || Number(form.kd) > 15) { triggerToast("K/D Ratio must be between 0 and 15."); return; }
    if (Number(form.wins) < 0 || !Number.isInteger(Number(form.wins))) { triggerToast("Total Match Wins must be a positive whole number."); return; }`
    );
}

// Item 17: Fix number field accepting letters "e", use inputMode="numeric"
code = code.replace(
    /type="number"(\s+)value=\{form\.kd}/g,
    `type="number" inputMode="decimal" step="0.01" min="0" max="15"$1value={form.kd} onKeyDown={(e) => ["e", "E", "-", "+"].includes(e.key) && e.preventDefault()}`
);
code = code.replace(
    /type="number"(\s+)value=\{form\.wins}/g,
    `type="number" inputMode="numeric" step="1" min="0"$1value={form.wins} onKeyDown={(e) => ["e", "E", "-", "+", "."].includes(e.key) && e.preventDefault()}`
);

// Item 18: Remove every game except CODM from Game dropdown
code = code.replace(
    /<select[^>]*value=\{form\.game\}[^>]*>[\s\S]*?<\/select>/,
    `<select value={form.game} onChange={e => setForm({ ...form, game: e.target.value })} style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "10px", borderRadius: 8, outline: "none", fontSize: "0.85rem" }}>
      <option value="codm">Call of Duty: Mobile</option>
   </select>`
);
code = code.replace(
    /<select[^>]*value=\{gameFilter\}[^>]*>[\s\S]*?<\/select>/,
    `<select value={gameFilter} onChange={e => setGameFilter(e.target.value)} style={{ background: "var(--surface)", border: "1px solid var(--outline-variant)", color: "var(--on-surface)", padding: "10px 14px", borderRadius: 8, fontSize: "0.85rem", outline: "none" }}>
      <option value="all">All Games</option>
      <option value="codm">CODM</option>
   </select>`
);

// Item 19: Fix "Post My Info" not saving (trigger api fetch after success)
code = code.replace(
    /await api\.recruitment\.post\(form\);[\s\S]*?setShowPostProfile\(false\);/,
    `await api.recruitment.post(form);
      triggerToast("Profile posted successfully!");
      setShowPostProfile(false);
      refreshRecruitments();`
);

fs.writeFileSync('frontend/app/recruitment/page.tsx', code);
console.log("Recruitment page patched with numeric verifications and API hooks.");
