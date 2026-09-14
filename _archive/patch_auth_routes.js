const fs = require('fs');
let c = fs.readFileSync('backend/routes/auth.js', 'utf8');
c = c.replace("router.post('/google', googleLogin);", "router.post('/google', async (req, res, next) => { try { await require('../controllers/authController').googleLogin(req, res, next); } catch(err) { res.status(500).json({success:false, message: 'EXPLICIT_ROUTER_CATCH: ' + err.message}) } });");
fs.writeFileSync('backend/routes/auth.js', c);
console.log('HOOK INJECTED');
