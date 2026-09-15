const fs = require('fs');

// FRONTEND
let apiContent = fs.readFileSync('frontend/lib/api.ts', 'utf8');
if (!apiContent.includes('banPlayer:')) {
    apiContent = apiContent.replace(
        'getStats: () => apiFetch<any>("/admin/stats"),',
        `getStats: () => apiFetch<any>("/admin/stats"),
    banPlayer: (userId: string, isBanned: boolean, reason?: string) => apiFetch(\`/admin/users/\${userId}/ban\`, { method: "POST", body: JSON.stringify({ isBanned, reason }) }),
    clearUserStrikes: (userId: string) => apiFetch(\`/admin/users/\${userId}/clear-strikes\`, { method: "POST" }),
    clearAllStrikes: () => apiFetch(\`/admin/platform/clear-strikes\`, { method: "POST" }),
    revokeSessions: (userId: string) => apiFetch(\`/admin/users/\${userId}/sessions\`, { method: "DELETE" }),
    deletePlayer: (userId: string) => apiFetch(\`/admin/users/\${userId}\`, { method: "DELETE" }),`
    );
    fs.writeFileSync('frontend/lib/api.ts', apiContent);
}

// BACKEND
let routeContent = fs.readFileSync('backend/routes/admin.js', 'utf8');
const backendRoutes = `
// Ban
router.post('/users/:id/ban', adminOnly, async (req, res) => {
  const { isBanned, reason } = req.body;
  await User.findByIdAndUpdate(req.params.id, { banned: isBanned, bannedReason: reason || '' });
  res.json({ success: true });
});
// Clear Strikes
router.post('/users/:id/clear-strikes', adminOnly, async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { warnings: 0, $unset: { conductRecord: 1 } });
  res.json({ success: true });
});
// Delete Sessions
router.delete('/users/:id/sessions', adminOnly, async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { jwtVersion: Date.now() }); 
  res.json({ success: true });
});
// Delete Player
router.delete('/users/:id', ownerOnly, async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});
// Clear All
router.post('/platform/clear-strikes', adminOnly, async (req, res) => {
  await User.updateMany({}, { warnings: 0, $unset: { conductRecord: 1 } });
  res.json({ success: true });
});
`;
if (!routeContent.includes('/users/:id/ban')) {
    routeContent = routeContent.replace('module.exports = router;', backendRoutes + '\nmodule.exports = router;');
    fs.writeFileSync('backend/routes/admin.js', routeContent);
}
console.log('done');
