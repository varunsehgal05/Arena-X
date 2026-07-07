const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Validate environment variables before starting
const { validateEnv } = require('./utils/envValidator');
validateEnv();

if (process.env.MOCK_DB === 'true') {
  const Module = require('module');
  const originalRequire = Module.prototype.require;
  Module.prototype.require = function(id) {
    if (id === 'mongoose') {
      const parentFile = this.filename || '';
      if (!parentFile.includes('mongoose-mock.js')) {
        return originalRequire.call(this, path.join(__dirname, 'mongoose-mock'));
      }
    }
    return originalRequire.apply(this, arguments);
  };
}

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Import middleware and utilities
const requestIdMiddleware = require('./middleware/requestId');
const { sanitizeBodyMiddleware } = require('./utils/sanitizer');
const { createErrorResponse, logError } = require('./utils/errorHandler');

const app = express();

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

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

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

// ── Routes ──
app.use('/api/auth',        require('./routes/auth'));
app.use('/api/tournaments', require('./routes/tournaments'));
app.use('/api/clans',       require('./routes/clans'));
app.use('/api/users',       require('./routes/users'));
app.use('/api/scrims',      require('./routes/scrims'));
app.use('/api/reports',     require('./routes/reports'));
app.use('/api/messages',    require('./routes/messages'));
app.use('/api/admin',       require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/communities',   require('./routes/communities'));
app.use('/api/search',        require('./routes/search'));
app.use('/api/recruitment',   require('./routes/recruitment'));
app.use('/api/groups',        require('./routes/groups'));
app.use('/api/clips',         require('./routes/clips'));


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
let server;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    server = app.listen(PORT, () => {
      console.log(`🚀 ARENA X API running on http://localhost:${PORT}`);
      console.log(`   Health: http://localhost:${PORT}/api/health`);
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
