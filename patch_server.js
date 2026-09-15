const fs = require('fs');
let srv = fs.readFileSync('backend/server.js', 'utf8');

// Inject trust proxy
if (!srv.includes("app.set('trust proxy', 1);")) {
    srv = srv.replace('const app = express();', "const app = express();\n\n// Explicitly trust the Render reverse proxy to prevent rate limiter asphyxiation\napp.set('trust proxy', 1);");
}

// Adjust Rate Limiters (if authLimiter is 30, push it up. if apiLimiter is 300, push it up)
srv = srv.replace(/max: 30(,| )/g, 'max: 1000$1');
srv = srv.replace(/max: 300(,| )/g, 'max: 5000$1');

fs.writeFileSync('backend/server.js', srv);
console.log('Successfully patched server.js proxy trust and rate limits!');
