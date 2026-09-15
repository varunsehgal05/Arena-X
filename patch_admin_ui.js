const fs = require('fs');

// Patch api.ts
let apiCode = fs.readFileSync('frontend/lib/api.ts', 'utf8');
if (!apiCode.includes('updateStats:')) {
  apiCode = apiCode.replace(/admin:\s*{/, "admin: {\n    updateStats: (id: string, payload: any) => apiClient.put(`/api/admin/users/${id}/stats`, payload),");
  fs.writeFileSync('frontend/lib/api.ts', apiCode);
  console.log("api.ts patched.");
}

// Patch admin/page.tsx
let pageCode = fs.readFileSync('frontend/app/admin/page.tsx', 'utf8');
if (!pageCode.includes('handleEditStats')) {
  pageCode = pageCode.replace(
    /const handleBanToggle = async /g,
    `const handleEditStats = async (userId: string, name: string) => {
      const eloInput = prompt("GOD MODE: Enter exact ELO to override for " + name);
      if (eloInput === null) return;
      const elo = parseInt(eloInput, 10);
      if (isNaN(elo)) return alert("Invalid ELO number.");
      if (!confirm("Are you sure you want to forcefully overwrite " + name + "'s ELO to " + elo + "?")) return;
      
      try {
        const res = await api.admin.updateStats(userId, { elo });
        if (res.data.success) {
          alert("GOD MODE: " + name + " ELO mutated to " + elo);
          if (document.getElementById("userSearchForm")) {
             document.getElementById("userSearchForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
          }
        } else alert(res.data.message);
      } catch(err) { alert(err.message); }
    };
    
    const handleBanToggle = async `
  );

  pageCode = pageCode.replace(
    /(<button[^>]*onClick={\(\) => handleDeletePlayer[^{]+}[^>]*>[\s\S]*?Delete Account<\/button>)/,
    `$1
                        <button
                          onClick={() => handleEditStats(u._id, u.name)}
                          style={{
                            background: "rgba(255, 69, 0, 0.15)",
                            color: "#ff4500",
                            border: "1px solid rgba(255, 69, 0, 0.4)",
                            padding: "6px 12px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "bold"
                          }}
                        >
                          GOD MODE: ELO
                        </button>`
  );
  fs.writeFileSync('frontend/app/admin/page.tsx', pageCode);
  console.log("admin/page.tsx UI patched.");
}
