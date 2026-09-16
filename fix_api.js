const fs = require('fs');
let apiTs = fs.readFileSync('frontend/lib/api.ts', 'utf8');

const searchStr = `  admin: {
    updateStats: (id: string,
    forceRemoveTeam: (tId: string, teamId: string) => apiClient.delete(\`/api/admin/tournaments/\${tId}/teams/\${teamId}\`),
    forceRemovePlayer: (tId: string, teamId: string, pId: string) => apiClient.delete(\`/api/admin/tournaments/\${tId}/teams/\${teamId}/players/\${pId}\`), payload: any) => apiClient.put(\`/api/admin/users/\${id}/stats\`, payload),`;

const replaceStr = `  admin: {
    updateStats: (id: string, payload: any) => apiFetch<any>(\`/admin/users/\${id}/stats\`, { method: "PUT", body: JSON.stringify(payload) }),
    forceRemoveTeam: (tId: string, teamId: string) => apiFetch<any>(\`/admin/tournaments/\${tId}/teams/\${teamId}\`, { method: "DELETE" }),
    forceRemovePlayer: (tId: string, teamId: string, pId: string) => apiFetch<any>(\`/admin/tournaments/\${tId}/teams/\${teamId}/players/\${pId}\`, { method: "DELETE" }),`;

if (apiTs.includes('forceRemovePlayer: (tId: string, teamId: string, pId: string) => apiClient.delete')) {
    apiTs = apiTs.replace(searchStr, replaceStr);
    fs.writeFileSync('frontend/lib/api.ts', apiTs);
    console.log('Fixed api.ts admin endpoints');
} else {
    console.log('Already fixed or not found');
}
