const fs = require('fs');

let apiCode = fs.readFileSync('frontend/lib/api.ts', 'utf8');
if (!apiCode.includes('forceRemoveTeam:')) {
    apiCode = apiCode.replace(/updateStats:.*?,/, "$&\n    forceRemoveTeam: (tId: string, teamId: string) => apiClient.delete(`/api/admin/tournaments/${tId}/teams/${teamId}`),\n    forceRemovePlayer: (tId: string, teamId: string, pId: string) => apiClient.delete(`/api/admin/tournaments/${tId}/teams/${teamId}/players/${pId}`),");
    fs.writeFileSync('frontend/lib/api.ts', apiCode);
}

let code = fs.readFileSync('frontend/app/tournaments/[id]/page.tsx', 'utf8');
if (!code.includes('handleGodKickTeam')) {
    code = code.replace(
        /const handleKickTeam = /g,
        `const handleGodKickTeam = async (teamId: string) => {
      if (!confirm("GOD MODE: Force delete this team from the tournament?")) return;
      try {
        const res = await api.admin.forceRemoveTeam(tournament._id, teamId);
        if(res.data.success) {
           alert("Team obliterated.");
           refreshTournament(tournament._id);
        }
      } catch (err) { alert(err.message); }
    };
    
    const handleGodRemovePlayer = async (teamId: string, pId: string) => {
      if (!confirm("GOD MODE: Rip this player out of their team?")) return;
      try {
        const res = await api.admin.forceRemovePlayer(tournament._id, teamId, pId);
        if(res.data.success) {
           alert("Player ripped successfully.");
           refreshTournament(tournament._id);
        }
      } catch(err) { alert(err.message); }
    };
    const handleKickTeam = `
    );
    fs.writeFileSync('frontend/app/tournaments/[id]/page.tsx', code);
}
console.log("God mode tournaments UI functions injected.");
