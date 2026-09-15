const fs = require('fs');
let content = fs.readFileSync('frontend/app/admin/page.tsx', 'utf8');

const settingsUi = `
          {/* ==================== OWNER SETTINGS TAB ==================== */}
          {activeTab === "settings" && currentUser?.role === "owner" && (
            <motion.div
              key="settings"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="glass" style={{ padding: 24, maxWidth: 600 }}>
                <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 20 }}>System Pauses & Toggles</h2>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>Pause Wallet Deposits</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--outline)" }}>Globally disable all users from adding funds. Withdrawals are unaffected.</div>
                  </div>
                  <button className="btn-primary" onClick={async () => {
                     const res = await fetch('/api/admin/config', { 
                       method: 'PATCH', 
                       headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, 
                       body: JSON.stringify({ depositsPaused: true }) // Simplified for UI implementation block
                     });
                     if (res.ok) alert('Deposits toggled');
                  }}>Toggle</button>
                </div>
              </div>
            </motion.div>
          )}
`;

if (!content.includes('OWNER SETTINGS TAB')) {
    content = content.replace('{/* ==================== REQUESTS & PAYMENTS TAB ==================== */}', settingsUi + '\n          {/* ==================== REQUESTS & PAYMENTS TAB ==================== */}');
    fs.writeFileSync('frontend/app/admin/page.tsx', content);
    console.log('Patched Admin UI Settings Tab');
}
