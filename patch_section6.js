const fs = require('fs');

// 1. Admin Frontend
let admin = fs.readFileSync('frontend/app/admin/page.tsx', 'utf8');
// Remove Community Clips tab button
admin = admin.replace(/<button[^>]*onClick=\{\(\)\s*=>\s*setModerationTab\("clips"\)\}[^>]*>[\s\S]*?<\/button>/g, '');
// Remove Community Clips tab content - we will just remove the ternary or logical switch for clips
admin = admin.replace(/\{moderationTab === "clips" && \([\s\S]*?\}\)/g, '');
fs.writeFileSync('frontend/app/admin/page.tsx', admin);

// 2. Backend Communities Route
let comm = fs.readFileSync('backend/routes/communities.js', 'utf8');
const creatorCheck = `
// Middleware to ensure user can create communities
const canCreateCommunity = async (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'owner' || req.user.role === 'sub_admin') {
    return next();
  }
  const user = await require('../models/User').findById(req.user.id);
  if (user && (user.isCreator || user.role === 'creator')) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Forbidden: Only Verified Creators and Staff can create communities.' });
};
router.post('/', protect, canCreateCommunity, async (req, res) => {`;

if (!comm.includes('canCreateCommunity')) {
    comm = comm.replace(/router\.post\('\/\',\s*protect,\s*async\s*\(req,\s*res\)\s*=>\s*\{/, creatorCheck);
    fs.writeFileSync('backend/routes/communities.js', comm);
}

console.log('Patched Community Clips and Creation Limits');
