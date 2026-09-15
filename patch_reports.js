const fs = require('fs');

// 1. Add api.users.search to frontend/lib/api.ts
let apiTs = fs.readFileSync('frontend/lib/api.ts', 'utf8');
if (!apiTs.includes('search: async (q: string) =>')) {
    apiTs = apiTs.replace(
        /export const api = \{\n  auth: \{/,
        `export const api = {
  users: {
    search: async (q: string) => {
      const res = await apiFetch<any>(\`/users?q=\${encodeURIComponent(q)}&limit=5\`, { method: "GET" });
      return Array.isArray(res) ? res : res.data || [];
    }
  },
  auth: {`
    );
    fs.writeFileSync('frontend/lib/api.ts', apiTs);
    console.log('Patched api.ts with users.search');
}

// 2. Patch frontend/app/reports/page.tsx to use autocomplete
let reportsPage = fs.readFileSync('frontend/app/reports/page.tsx', 'utf8');
if (!reportsPage.includes('userSearchResults')) {
    const replacementImports = `import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useDebounce } from "use-debounce";`;

    reportsPage = reportsPage.replace(/import \{ useState \} from "react";\nimport \{ api \} from "@/lib\/api";/, replacementImports);

    const replacementState = `  const [error, setError] = useState("");

  const [debouncedTarget] = useDebounce(targetId, 300);
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (debouncedTarget.length >= 2 && showDropdown) {
      api.users.search(debouncedTarget).then(data => {
        setUserSearchResults(data || []);
      }).catch(() => {});
    } else {
      setUserSearchResults([]);
    }
  }, [debouncedTarget, showDropdown]);
`;

    reportsPage = reportsPage.replace(/const \[error, setError\] = useState\(""\);/, replacementState);

    const newTargetIdInput = `<div style={{ position: "relative" }}>
                <input 
                  value={targetId} 
                  onChange={(e) => {
                    setTargetId(e.target.value);
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  placeholder="Enter player tag or ID (e.g. #A52F8D)" 
                  style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", color: "#e2e2e2", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" }} 
                />
                {showDropdown && userSearchResults.length > 0 && (
                  <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "var(--surface-container)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, marginTop: 4, zIndex: 50, maxHeight: 200, overflowY: "auto", boxShadow: "0 10px 40px rgba(0,0,0,0.5)" }}>
                    {userSearchResults.map(u => (
                      <div 
                        key={u._id} 
                        onClick={() => {
                          setTargetId(u.tag || u.username);
                          setShowDropdown(false);
                        }}
                        style={{ padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.05)" }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(188,19,254,0.1)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                      >
                        <img src={u.avatar || \`https://api.dicebear.com/7.x/initials/svg?seed=\${u.username}&background=bc13fe&color=fff\`} style={{ width: 24, height: 24, borderRadius: "50%" }} />
                        <span style={{ fontSize: "0.85rem", color: "#fff", fontWeight: 600 }}>{u.username}</span>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>{u.tag}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>`;

    reportsPage = reportsPage.replace(/<input value=\{targetId\} onChange=\{\(e\) => setTargetId\(e.target.value\)\} placeholder="Enter player tag or ID \(e.g. #A52F8D\)" style=\{\{.*?\}\} \/>/, newTargetIdInput);

    fs.writeFileSync('frontend/app/reports/page.tsx', reportsPage);
    console.log('Patched reports page with autocomplete dropdown');
}

// Ensure use-debounce is installed
const cp = require('child_process');
cp.execSync('npm install use-debounce --legacy-peer-deps', { cwd: 'frontend', stdio: 'inherit' });
