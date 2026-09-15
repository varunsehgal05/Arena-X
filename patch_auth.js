const fs = require('fs');

// 1. Fix server.js
let server = fs.readFileSync('backend/routes/auth.js', 'utf8');
const pauseBlock = `
// SYSTEM LAUNCH PAUSES
const isRegistrationPaused = true;
const isGooglePaused = true;

const pauseRegistration = (req, res, next) => {
  if (isRegistrationPaused) return res.status(403).json({ success: false, message: 'New user registrations are temporarily paused for system launch. Please try again later.' });
  next();
};

const pauseGoogle = (req, res, next) => {
  if (isGooglePaused) return res.status(403).json({ success: false, message: 'Google Authentication is currently paused. Please try again later.' });
  next();
};

router.post('/register', pauseRegistration, register);`;

server = server.replace("router.post('/register', register);", pauseBlock);

const googleBlock = `router.post('/login', login);
router.post('/google', pauseGoogle, async (req, res, next) => { try { await require('../controllers/authController').googleLogin(req, res, next); } catch(err) { res.status(500).json({success:false, message: 'EXPLICIT_ROUTER_CATCH: ' + err.message}) } });`;

server = server.replace(`router.post('/login', login);\nrouter.post('/google', async (req, res, next) => { try { await require('../controllers/authController').googleLogin(req, res, next); } catch(err) { res.status(500).json({success:false, message: 'EXPLICIT_ROUTER_CATCH: ' + err.message}) } });`, googleBlock);

fs.writeFileSync('backend/routes/auth.js', server);
console.log('Patched auth.js');
