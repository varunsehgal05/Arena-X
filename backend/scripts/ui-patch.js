const fs = require('fs');
try {
    let adminPath = 'frontend/app/admin/page.tsx';
    let admin = fs.readFileSync(adminPath, 'utf8');
    admin = admin.replace(/v\.warningsCount\s*>=\s*3/g, '(v.warningNumber || v.warningsCount || 0) >= 3');
    admin = admin.replace(/{v\.warningsCount}\s*\/\s*3/g, '{v.warningNumber || v.warningsCount || 0} / 3');
    fs.writeFileSync(adminPath, admin);

    let idPath = 'frontend/app/tournaments/[id]/page.tsx';
    let idFile = fs.readFileSync(idPath, 'utf8');
    idFile = idFile.replace('const [chatChannel, setChatChannel] = useState<"public" | "private">("public");', 'const [showPauseModal, setShowPauseModal] = useState(false);\n  const [chatChannel, setChatChannel] = useState<"public" | "private">("public");');

    idFile = idFile.replace('alert(e instanceof Error ? e.message : "Failed to send message");', 'alert(e instanceof Error ? e.message : "Message blocked. Your account has been temporarily muted for 24 hours.");');

    const searchStr = `                    <button
                      onClick={() => {
                        if (confirm("Pause tournament for today? Players can schedule scrims after hours.")) {
                          alert("Tournament paused for today.");
                        }
                      }}`;
    const replStr = `                    <button
                      onClick={() => setShowPauseModal(true)}
                      className="btn-ghost"
                      style={{ width: "100%", justifyContent: "center", borderColor: "#fbbf24", color: "#fbbf24", marginBottom: 10 }}
                    >
                      Call it a Day (Pause)
                    </button>
                  )}
                  {showPauseModal && (
                    <div className="glass" style={{ padding: 16, border: "1px solid rgba(251,191,36,0.5)", marginBottom: 10, background: "rgba(0,0,0,0.8)" }}>
                      <h4 style={{ color: "#fbbf24", margin: "0 0 8px", fontSize: "0.9rem" }}>Pause tournament?</h4>
                      <p style={{ color: "var(--outline)", fontSize: "0.75rem", marginBottom: 16 }}>Players can manually schedule ad-hoc scrims after hours.</p>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={() => setShowPauseModal(false)} className="btn-ghost" style={{ flex: 1, padding: 8, fontSize: "0.7rem", color: "var(--on-surface-variant)" }}>Cancel</button>
                        <button onClick={async () => {
                           try {
                             const tid = String(tournament._id || tournament.id);
                             await api.tournaments.update(tid, { calledItADay: true });
                             setShowPauseModal(false);
                             refreshTournament(tid);
                           } catch(e) { }
                        }} className="btn-solid" style={{ flex: 1, background: "rgba(251,191,36,0.15)", color: "#fbbf24", padding: 8, fontSize: "0.7rem" }}>Confirm</button>
                      </div>
                    </div>
                  )}
                  {false && (
                    <button
                      onClick={() => {}}`;

    idFile = idFile.replace(searchStr, replStr);
    fs.writeFileSync(idPath, idFile);
    console.log("Success");
} catch (e) { console.error(e) }
