const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });


// Validate environment variables before starting
const { validateEnv } = require('./utils/envValidator');
validateEnv();

const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { initSocket } = require('./utils/socket');

// Import middleware and utilities
const requestIdMiddleware = require('./middleware/requestId');
const { sanitizeBodyMiddleware } = require('./utils/sanitizer');
const { createErrorResponse, logError } = require('./utils/errorHandler');

const app = express();

// Explicitly trust the Render reverse proxy to prevent rate limiter asphyxiation
app.set('trust proxy', 1);
const server = http.createServer(app);

// Start autonomous chron jobs on boot
const { startCronJobs } = require('./utils/cronJobs');
startCronJobs();

// ── Security & Middleware ──
// Add request ID for tracing
app.use(requestIdMiddleware);

// Enhanced Helmet security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  frameOptions: { action: 'DENY' },
}));

// Build allowed origins from CLIENT_URL (comma-separated for multiple origins)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

// Explicit Vercel preview domain whitelist (not wildcard)
const VERCEL_PREVIEW_REGEX = /^https:\/\/arena-x-frontend[\w-]*\.vercel\.app$/;

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || VERCEL_PREVIEW_REGEX.test(origin)) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Device-ID'],
}));

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ limit: '8mb', extended: true }));

// Sanitize all inputs
app.use(sanitizeBodyMiddleware);

if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'ARENA X API is running',
    env: process.env.NODE_ENV,
    time: new Date().toISOString(),
  });
});

// force-reset endpoint REMOVED — security risk (unauthenticated user wipe)
// ── Security & Rate Limiting ──
const rateLimit = require('express-rate-limit');

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000,
  message: { success: false, message: 'Too many requests from this IP, please try again in 15 minutes.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' }
});

app.use('/api', globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/google', authLimiter);
app.use('/api/auth/firebase-login', authLimiter);

// ── Routes ──
app.use('/api/auth', require('./routes/auth'));
app.use('/api/auth', require('./routes/firebaseAuth'));
app.use('/api/tournaments', require('./routes/tournaments'));
app.use('/api/clans', require('./routes/clans'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/users', require('./routes/users'));
app.use('/api/scrims', require('./routes/scrims'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/communities', require('./routes/communities'));
app.use('/api/search', require('./routes/search'));
app.use('/api/creator-offers', require('./routes/creatorOffers'));
app.use('/api/recruitment', require('./routes/recruitment'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/support', require('./routes/support'));

app.use('/api/pusher', require('./routes/pusherAuth'));
// duplicate payments route removed
app.use('/api/feedback', require('./routes/feedback'));


// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    requestId: req.id,
  });
});

// ── Global error handler ──
app.use((err, req, res, next) => {
  logError(err, req, req.id);

  const isDev = process.env.NODE_ENV === 'development';
  const errorResponse = createErrorResponse(err, isDev);
  errorResponse.requestId = req.id;

  res.status(err.statusCode || 500).json(errorResponse);
});

// ── MongoDB + Start ──
const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV === 'development') {
  const dns = require('dns');
  // Override Node's default resolver to bypass local Windows ISP SRV lookup blocks
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB connected');
    const setupIndexes = require('./utils/setupIndexes');
    await setupIndexes();

    // Auto-seed if database is empty or FORCE_RESEED is set
    try {
      const User = require('./models/User');
      const userCount = await User.countDocuments({});
      const forceReseed = process.env.FORCE_RESEED === 'true';
      if (userCount === 0 || forceReseed) {
        console.log(forceReseed ? '🌱 FORCE_RESEED enabled. Wiping and re-seeding...' : '🌱 Database is empty. Running initial seeder...');
        const seedData = require('./seed');
        await seedData({ force: true });
        if (forceReseed) {
          console.log('⚠️  Remember to remove FORCE_RESEED env var from Render to prevent re-seeding on next restart.');
        }
      } else {
        console.log(`🌱 Database has ${userCount} existing users. Skipping auto-seeder.`);
      }
    } catch (seedErr) {
      console.error('⚠️ Auto-seeding failed:', seedErr);
    }

    // Initialize Socket.io
    initSocket(server);

    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 ARENA X API running on port ${PORT}`);
      console.log(`   Health: /api/health`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ── Graceful Shutdown ──
async function gracefulShutdown() {
  console.log('\n📋 Graceful shutdown initiated...');

  if (server) {
    server.close(async () => {
      console.log('✅ Server closed');
      try {
        await mongoose.disconnect();
        console.log('✅ MongoDB disconnected');
        process.exit(0);
      } catch (err) {
        console.error('❌ Error during shutdown:', err);
        process.exit(1);
      }
    });
  }
}

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

module.exports = app;
