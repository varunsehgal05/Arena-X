const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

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

const app = express();

// ── Security & Middleware ──
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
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
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ──
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server Error' });
});

// ── MongoDB + Start ──
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 ARENA X API running on http://localhost:${PORT}`);
      console.log(`   Health: http://localhost:${PORT}/api/health`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;
