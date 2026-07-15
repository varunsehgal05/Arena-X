/**
 * ARENA X — Content Creator Application & Commentary Booking Integration Test
 * Runs against MOCK_DB on port 5002
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const Module = require('module');

const originalRequire = Module.prototype.require;
Module.prototype.require = function(id) {
  if (id === 'mongoose') {
    const parentFile = this.filename || '';
    if (!parentFile.includes('mongoose-mock.js')) {
      return originalRequire.call(this, path.join(__dirname, '../mongoose-mock'));
    }
  }
  return originalRequire.apply(this, arguments);
};

process.env.PORT = '5002';
process.env.MOCK_DB = 'true';
process.env.JWT_SECRET = 'testsecret_longer_key_for_jwt_32char';
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://mock';
process.env.CLIENT_URL = 'http://localhost:3000';

const DB_PATH = path.join(__dirname, '../mock-db.json');
const DB_BACKUP = path.join(__dirname, '../mock-db.backup.json');
const BASE = 'http://localhost:5002/api';

let passed = 0;
let failed = 0;
let tc = 0;

function nextId() {
  tc += 1;
  return `TC_CREATOR_${String(tc).padStart(3, '0')}`;
}

async function run(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`✅ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`❌ ${name}: ${err.message}`);
  }
}

async function req(method, urlPath, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function waitForHealth(maxMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Server did not become healthy');
}

async function registerUser(label, extra = {}) {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    name: `${label} User`,
    username: `${label.toLowerCase()}_${suffix}`,
    email: `${label.toLowerCase()}_${suffix}@test.arenax.gg`,
    phone: `+9199${String(suffix).slice(-8).padStart(8, '0')}`,
    password: 'password123',
  };
  const { status, json } = await req('POST', '/auth/register', { body: payload });
  assert.strictEqual(status, 201, json.message || 'register failed');
  assert.ok(json.token, 'missing token');
  return { ...json, email: payload.email, username: payload.username, password: payload.password };
}

async function main() {
  if (fs.existsSync(DB_PATH)) {
    fs.copyFileSync(DB_PATH, DB_BACKUP);
  }

  // Start the server
  require('../server.js');
  await waitForHealth();

  // Import User model after server starts to ensure mock mongoose is set up
  const User = require('../models/User');

  console.log('🏁 Starting Content Creator & Booking Test Suite...\n');

  let creatorUser, adminUser;
  let creatorToken, adminToken;

  await run(nextId() + ' Setup test users', async () => {
    creatorUser = await registerUser('ZeroXPlayer');
    creatorToken = creatorUser.token;

    adminUser = await registerUser('VarunAdmin');
    
    // Promote VarunAdmin to admin role in DB
    await User.findByIdAndUpdate(adminUser.user.id, { role: 'admin' });
    
    // Log in again to get token with admin claims if applicable
    const { status, json } = await req('POST', '/auth/login', {
      body: {
        identifier: adminUser.username,
        password: 'password123'
      }
    });
    assert.strictEqual(status, 200);
    adminToken = json.token;

    assert.ok(creatorToken);
    assert.ok(adminToken);
  });

  await run(nextId() + ' Apply as Content Creator', async () => {
    const payload = {
      platformName: 'YouTube',
      channelLink: 'https://youtube.com/c/ZeroXPlayer',
      subscribers: 150000,
      description: 'CoD Mobile Competitive commentator.'
    };
    const { status, json } = await req('POST', '/users/creator/apply', {
      token: creatorToken,
      body: payload
    });
    assert.strictEqual(status, 200, json.message);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.user.creatorStatus, 'applied');
  });

  await run(nextId() + ' Get pending creator applications as Admin', async () => {
    const { status, json } = await req('GET', '/users/admin/creators', {
      token: adminToken
    });
    assert.strictEqual(status, 200);
    const app = json.data.find(c => String(c._id) === String(creatorUser.user.id));
    assert.ok(app);
    assert.strictEqual(app.creatorStatus, 'applied');
    assert.strictEqual(app.creatorPlatformInfo.platformName, 'YouTube');
  });

  await run(nextId() + ' Approve creator application as Admin', async () => {
    const { status, json } = await req('POST', `/users/admin/creators/${creatorUser.user.id}/approve`, {
      token: adminToken
    });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.creatorStatus, 'approved');
    assert.strictEqual(json.data.isCreator, true);
    assert.strictEqual(json.data.role, 'creator');
  });

  await run(nextId() + ' Fetch approved creators list', async () => {
    const { status, json } = await req('GET', '/users/creators/approved', {
      token: adminToken
    });
    assert.strictEqual(status, 200);
    const approvedCreator = json.data.find(c => String(c._id) === String(creatorUser.user.id));
    assert.ok(approvedCreator);
  });

  let tournamentId;
  await run(nextId() + ' Setup tournament hosted by Admin', async () => {
    const payload = {
      title: 'Commentary Test Cup',
      game: 'CODM',
      mode: '5v5 MP',
      entryFee: 100,
      prizePool: 2000,
      maxTeams: 16,
      startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      map: 'Raid',
      rules: 'Test rules.',
      region: 'IN',
      tags: ['test']
    };
    const { status, json } = await req('POST', '/tournaments', {
      token: adminToken,
      body: payload
    });
    assert.strictEqual(status, 201);
    assert.ok(json.data._id);
    tournamentId = json.data._id;
  });

  let bookingId;
  await run(nextId() + ' Book Creator for the tournament', async () => {
    const { status, json } = await req('POST', `/tournaments/${tournamentId}/book-commentary`, {
      token: adminToken,
      body: {
        creatorId: creatorUser.user.id,
        bookingFee: 500,
        notes: 'Please cover the grand finals!'
      }
    });
    assert.strictEqual(status, 201, json.message);
    assert.strictEqual(json.success, true);
    assert.ok(json.data._id);
    bookingId = json.data._id;
    assert.strictEqual(json.data.status, 'pending');
    assert.strictEqual(json.data.bookingFee, 500);
    assert.strictEqual(json.data.notes, 'Please cover the grand finals!');
  });

  await run(nextId() + ' Get commentary bookings for the tournament', async () => {
    const { status, json } = await req('GET', `/tournaments/${tournamentId}/commentary-bookings`, {
      token: adminToken
    });
    assert.strictEqual(status, 200);
    const booking = json.data.find(b => String(b._id) === String(bookingId));
    assert.ok(booking);
    assert.strictEqual(booking.status, 'pending');
    assert.strictEqual(booking.bookingFee, 500);
  });

  await run(nextId() + ' Get my bookings as Creator', async () => {
    const { status, json } = await req('GET', '/tournaments/creator/my-bookings', {
      token: creatorToken
    });
    assert.strictEqual(status, 200);
    const booking = json.data.find(b => String(b._id) === String(bookingId));
    assert.ok(booking);
    assert.strictEqual(booking.status, 'pending');
  });

  await run(nextId() + ' Accept the booking as Creator', async () => {
    const { status, json } = await req('POST', `/tournaments/commentary-bookings/${bookingId}/accept`, {
      token: creatorToken
    });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.status, 'accepted');
  });

  await run(nextId() + ' Verify booking status is accepted', async () => {
    const { status, json } = await req('GET', `/tournaments/${tournamentId}/commentary-bookings`, {
      token: adminToken
    });
    assert.strictEqual(status, 200);
    const booking = json.data.find(b => String(b._id) === String(bookingId));
    assert.strictEqual(booking.status, 'accepted');
  });

  console.log('\n────────────────────────────────');
  console.log(`Results: ${passed} passed, ${failed} failed (${tc} total)`);
  console.log('────────────────────────────────\n');

  if (fs.existsSync(DB_BACKUP)) {
    fs.copyFileSync(DB_BACKUP, DB_PATH);
    fs.unlinkSync(DB_BACKUP);
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal:', err);
  if (fs.existsSync(DB_BACKUP)) {
    fs.copyFileSync(DB_BACKUP, DB_PATH);
    fs.unlinkSync(DB_BACKUP);
  }
  process.exit(1);
});
