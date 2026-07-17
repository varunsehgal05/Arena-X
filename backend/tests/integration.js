/**
 * ARENA X — Integration Test Suite (104 cases)
 * Runs against MOCK_DB on port 5001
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

process.env.PORT = '5001';
process.env.MOCK_DB = 'true';
process.env.JWT_SECRET = 'testsecret_longer_key_for_jwt_32char';
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://mock';
process.env.CLIENT_URL = 'http://localhost:3000';

const DB_PATH = path.join(__dirname, '../mock-db.json');
const DB_BACKUP = path.join(__dirname, '../mock-db.backup.json');
const BASE = 'http://localhost:5001/api';

const EMPTY_DB = {
  users: [], clans: [], tournaments: [], scrims: [], reports: [],
  leaderboards: [], messages: [], wallettransactions: [], notifications: [],
  communities: [], communityposts: [], chatviolations: [], videoposts: [],
};

let passed = 0;
let failed = 0;
let tc = 0;

function nextId() {
  tc += 1;
  return `TC${String(tc).padStart(3, '0')}`;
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
    ...extra,
  };
  const { status, json } = await req('POST', '/auth/register', { body: payload });
  assert.strictEqual(status, 201, json.message || 'register failed');
  assert.ok(json.token, 'missing token');
  return { ...json, email: payload.email, username: payload.username, password: payload.password };
}

async function login(identifier, password) {
  const { status, json } = await req('POST', '/auth/login', { body: { identifier, password } });
  assert.strictEqual(status, 200, json.message || 'login failed');
  return json;
}

async function getWallet(token) {
  const { status, json } = await req('GET', '/users/wallet', { token });
  assert.strictEqual(status, 200);
  return json;
}

async function main() {
  if (fs.existsSync(DB_PATH)) {
    fs.copyFileSync(DB_PATH, DB_BACKUP);
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2));

  require('../server.js');
  await waitForHealth();

  const User = require('../models/User');
  const Clan = require('../models/Clan');
  const suffix = Date.now();

  const userA = await registerUser('UserA');
  const userB = await registerUser('UserB');
  const userC = await registerUser('UserC');
  const adminUser = await registerUser('Admin');
  await User.findByIdAndUpdate(userA.user.id, { isEmailVerified: true });
  await User.findByIdAndUpdate(userB.user.id, { isEmailVerified: true });
  await User.findByIdAndUpdate(userC.user.id, { isEmailVerified: true });
  await User.findByIdAndUpdate(adminUser.user.id, { role: 'admin', walletBalance: 5000, isEmailVerified: true });

  const tokenA = userA.token;
  const tokenB = userB.token;
  const tokenC = userC.token;
  const admin = (await login(adminUser.email, adminUser.password)).token;

  // ── Feature 1: Wallet Deposits (TC001-TC012) ──
  await run(nextId() + ' Deposit $10 for User A', async () => {
    const before = (await getWallet(tokenA)).balance;
    const { status, json } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 10 } });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.balance, before + 10);
  });
  await run(nextId() + ' Deposit $50 for User B', async () => {
    const before = (await getWallet(tokenB)).balance;
    const { status, json } = await req('POST', '/users/wallet/deposit', { token: tokenB, body: { amount: 50 } });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.balance, before + 50);
  });
  await run(nextId() + ' Deposit $100 for User C', async () => {
    const before = (await getWallet(tokenC)).balance;
    const { status, json } = await req('POST', '/users/wallet/deposit', { token: tokenC, body: { amount: 100 } });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.balance, before + 100);
  });
  await run(nextId() + ' Deposit boundary $0.01', async () => {
    const { status, json } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 0.01 } });
    assert.strictEqual(status, 200);
    assert.ok(json.balance >= 10.01);
  });
  await run(nextId() + ' Deposit large $1000000', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenC, body: { amount: 1000000 } });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Deposit $0 fails', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 0 } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Deposit negative fails', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: -5 } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Sequential deposits cumulative', async () => {
    await req('POST', '/users/wallet/deposit', { token: tokenB, body: { amount: 25 } });
    const w = await getWallet(tokenB);
    assert.ok(w.balance >= 75);
  });
  await run(nextId() + ' Deposits independent per user', async () => {
    const wA = await getWallet(tokenA);
    const wB = await getWallet(tokenB);
    assert.notStrictEqual(wA.balance, 0);
    assert.notStrictEqual(wB.balance, 0);
  });
  await run(nextId() + ' Deposit invalid nested object fails', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: { amount: 10 } } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Deposit NaN string fails', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 'NaN' } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Deposit null amount fails', async () => {
    const { status } = await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: null } });
    assert.strictEqual(status, 400);
  });

  // ── Feature 2: Wallet Withdrawals (TC013-TC024) ──
  await run(nextId() + ' Withdraw $5 User A', async () => {
    const before = (await getWallet(tokenA)).balance;
    const { status, json } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 5 } });
    assert.strictEqual(status, 200);
    assert.strictEqual(json.balance, before - 5);
  });
  await run(nextId() + ' Withdraw $20 User B', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenB, body: { amount: 20 } });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Withdraw boundary $0.01', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 0.01 } });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Withdraw $0 fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 0 } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Withdraw negative fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: -10 } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Sequential withdrawals', async () => {
    await req('POST', '/users/wallet/withdraw', { token: tokenB, body: { amount: 5 } });
    const w = await getWallet(tokenB);
    assert.ok(w.balance >= 0);
  });
  await run(nextId() + ' Withdraw A does not affect B', async () => {
    const before = (await getWallet(tokenB)).balance;
    await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 1 } });
    const after = (await getWallet(tokenB)).balance;
    assert.strictEqual(before, after);
  });
  await run(nextId() + ' Insufficient funds fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 99999999 } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Withdraw invalid object fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: { amount: 5 } } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Withdraw NaN fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 'NaN' } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Withdraw null fails', async () => {
    const { status } = await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: null } });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Withdraw exact balance to zero allowed', async () => {
    const w = await getWallet(tokenC);
    if (w.balance > 0) {
      const { status, json } = await req('POST', '/users/wallet/withdraw', { token: tokenC, body: { amount: w.balance } });
      assert.strictEqual(status, 200);
      assert.strictEqual(json.balance, 0);
    }
  });

  // ── Feature 3: Transaction Logging (TC025-TC035) ──
  await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 100 } });
  await run(nextId() + ' Transaction log after deposit', async () => {
    const w = await getWallet(tokenA);
    assert.ok(w.transactions.length >= 1);
  });
  await run(nextId() + ' Deposit log type credit', async () => {
    const w = await getWallet(tokenA);
    const credit = w.transactions.find((t) => t.type === 'credit');
    assert.ok(credit);
    assert.ok(credit.amount > 0);
  });
  await run(nextId() + ' Transaction log after withdraw', async () => {
    await req('POST', '/users/wallet/withdraw', { token: tokenA, body: { amount: 10 } });
    const w = await getWallet(tokenA);
    assert.ok(w.transactions.some((t) => t.type === 'debit'));
  });
  await run(nextId() + ' Withdraw log type debit', async () => {
    const w = await getWallet(tokenA);
    const debit = w.transactions.find((t) => t.type === 'debit');
    assert.ok(debit);
  });
  await run(nextId() + ' Transaction list contains all logs', async () => {
    const w = await getWallet(tokenA);
    assert.ok(w.transactions.length >= 2);
  });
  await run(nextId() + ' Transaction list sorted/limit', async () => {
    const { status, json } = await req('GET', '/users/wallet/transactions', { token: tokenA });
    assert.strictEqual(status, 200);
    assert.ok(Array.isArray(json.data));
  });
  await run(nextId() + ' Transaction references stored for tournaments', async () => {
    const tempTRes = await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Temp Cup ${suffix}`,
        game: 'CODM', mode: '5v5 MP', entryFee: 20, prizePool: 100,
        maxTeams: 8, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    assert.strictEqual(tempTRes.status, 201);
    const tempT = tempTRes.json.data;
    const joinRes = await req('POST', `/tournaments/${tempT._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);
    const wallet = await getWallet(tokenA);
    const hasReference = wallet.transactions.some((t) => t.type === 'debit' && t.reference === String(tempT._id));
    assert.ok(hasReference, 'Transaction log should reference the joined tournament ID');
  });
  await run(nextId() + ' History preserved across transactions', async () => {
    const before = (await getWallet(tokenA)).transactions.length;
    await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 1 } });
    const after = (await getWallet(tokenA)).transactions.length;
    assert.ok(after > before);
  });
  await run(nextId() + ' Users cannot modify transaction records', async () => {
    const { status } = await req('PATCH', '/users/wallet/transactions/fake', { token: tokenA, body: {} });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' Failed deposit creates no extra balance', async () => {
    const before = (await getWallet(tokenB)).balance;
    await req('POST', '/users/wallet/deposit', { token: tokenB, body: { amount: -1 } });
    const after = (await getWallet(tokenB)).balance;
    assert.strictEqual(before, after);
  });
  await run(nextId() + ' Failed withdraw no balance change', async () => {
    const before = (await getWallet(tokenB)).balance;
    await req('POST', '/users/wallet/withdraw', { token: tokenB, body: { amount: 999999999 } });
    const after = (await getWallet(tokenB)).balance;
    assert.strictEqual(before, after);
  });

  // Setup tournaments
  await req('POST', '/users/wallet/deposit', { token: tokenA, body: { amount: 500 } });
  await req('POST', '/users/wallet/deposit', { token: tokenB, body: { amount: 500 } });

  const freeT = (await req('POST', '/tournaments', {
    token: admin,
    body: {
      title: `Free Cup ${suffix}`,
      game: 'CODM', mode: '5v5 MP', entryFee: 0, prizePool: 100,
      maxTeams: 8, status: 'open',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
    },
  })).json.data;

  const paidT = (await req('POST', '/tournaments', {
    token: admin,
    body: {
      title: `Paid Cup ${suffix}`,
      game: 'CODM', mode: '5v5 MP', entryFee: 100, prizePool: 1000,
      maxTeams: 8, status: 'open',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
    },
  })).json.data;

  const liveT = (await req('POST', '/tournaments', {
    token: admin,
    body: {
      title: `Live Cup ${suffix}`,
      game: 'CODM', mode: '5v5 MP', entryFee: 50, prizePool: 500,
      maxTeams: 8, status: 'live',
      startsAt: new Date(Date.now() - 3600000).toISOString(),
    },
  })).json.data;

  // ── Feature 4: Tournament Registration (TC036-TC047) ──
  await run(nextId() + ' Join free tournament', async () => {
    const { status } = await req('POST', `/tournaments/${freeT._id}/join`, { token: tokenA });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Join paid tournament', async () => {
    const before = (await getWallet(tokenB)).balance;
    const { status } = await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenB });
    assert.strictEqual(status, 200);
    const after = (await getWallet(tokenB)).balance;
    assert.strictEqual(after, before - 100);
  });
  await run(nextId() + ' Wallet deducted by entry fee', async () => {
    const w = await getWallet(tokenB);
    assert.ok(w.transactions.some((t) => t.type === 'debit' && t.amount === 100));
  });
  await run(nextId() + ' Join fails insufficient balance', async () => {
    await User.findByIdAndUpdate(userC.user.id, { walletBalance: 0 });
    const { status } = await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenC });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Multiple users join same tournament', async () => {
    await req('POST', '/users/wallet/deposit', { token: tokenC, body: { amount: 200 } });
    const { status } = await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenC });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Join non-existent tournament 404', async () => {
    const { status } = await req('POST', '/tournaments/000000000000000000000001/join', { token: tokenA });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' Join live tournament fails', async () => {
    const { status } = await req('POST', `/tournaments/${liveT._id}/join`, { token: tokenA });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Join updates teams array', async () => {
    const { json } = await req('GET', `/tournaments/${paidT._id}`, { token: tokenA });
    assert.ok(json.data.teams.length >= 2);
  });
  await run(nextId() + ' Join full tournament fails', async () => {
    const fullT = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Full Cup ${suffix}`, game: 'CODM', mode: '1v1', entryFee: 0, prizePool: 10,
        maxTeams: 1, status: 'open', startsAt: new Date(Date.now() + 86400000).toISOString(),
        teams: [{ players: [adminUser.user.id], paid: false }],
      },
    })).json.data;
    const { status } = await req('POST', `/tournaments/${fullT._id}/join`, { token: tokenA });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Join debit logged with reference', async () => {
    const w = await getWallet(tokenB);
    assert.ok(w.transactions.some((t) => t.reference === String(paidT._id)));
  });
  await run(nextId() + ' Duplicate join fails', async () => {
    const { status } = await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenB });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Entry fee logged as debit', async () => {
    const w = await getWallet(tokenB);
    assert.ok(w.transactions.some((t) => t.type === 'debit' && t.description.includes('Tournament Entry')));
  });

  // ── Feature 5: Tournament Leave & Refunds (TC048-TC058) ──
  await run(nextId() + ' Leave tournament when registered', async () => {
    const { status } = await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenC });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Leave free tournament no refund needed', async () => {
    const { status } = await req('POST', `/tournaments/${freeT._id}/leave`, { token: tokenA });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Leave paid tournament refunds fee', async () => {
    await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenB });
    const before = (await getWallet(tokenB)).balance;
    await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenB });
    const after = (await getWallet(tokenB)).balance;
    assert.strictEqual(after, before + 100);
  });
  await run(nextId() + ' Refund creates credit transaction', async () => {
    const w = await getWallet(tokenB);
    assert.ok(w.transactions.some((t) => t.type === 'credit' && t.description.includes('Refund')));
  });
  await run(nextId() + ' Leave live tournament fails', async () => {
    await req('POST', `/tournaments/${liveT._id}/join`, { token: tokenA });
    const { status } = await req('POST', `/tournaments/${liveT._id}/leave`, { token: tokenA });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Leave non-existent tournament 404', async () => {
    const { status } = await req('POST', '/tournaments/000000000000000000000001/leave', { token: tokenA });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' Leave when not registered fails', async () => {
    const { status } = await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenA });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Leave removes user from teams', async () => {
    await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenA });
    await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenA });
    const { json } = await req('GET', `/tournaments/${paidT._id}`, { token: tokenA });
    const inTeams = json.data.teams.some((team) => team.players.some((p) => String(p) === String(userA.user.id)));
    assert.strictEqual(inTeams, false);
  });
  await run(nextId() + ' Join leave rejoin balance check', async () => {
    const start = (await getWallet(tokenB)).balance;
    await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenB });
    await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenB });
    await req('POST', `/tournaments/${paidT._id}/join`, { token: tokenB });
    const end = (await getWallet(tokenB)).balance;
    assert.strictEqual(end, start - 100);
  });
  await run(nextId() + ' Refund log has correct reference', async () => {
    const w = await getWallet(tokenB);
    assert.ok(w.transactions.some((t) => t.reference === String(paidT._id) && t.type === 'credit'));
  });
  await run(nextId() + ' Repeated leave fails', async () => {
    const first = await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenB });
    assert.strictEqual(first.status, 200);
    const { status } = await req('POST', `/tournaments/${paidT._id}/leave`, { token: tokenB });
    assert.strictEqual(status, 400);
  });

  // ── Feature 6: Admin Tournament Deletion (TC059-TC069) ──
  const delT = (await req('POST', '/tournaments', {
    token: admin,
    body: {
      title: `Delete Cup ${suffix}`, game: 'CODM', mode: '5v5', entryFee: 75, prizePool: 300,
      maxTeams: 4, status: 'open', startsAt: new Date(Date.now() + 86400000).toISOString(),
    },
  })).json.data;

  await req('POST', `/tournaments/${delT._id}/join`, { token: tokenA });
  await req('POST', `/tournaments/${delT._id}/join`, { token: tokenC });

  await run(nextId() + ' Admin deletes tournament', async () => {
    const { status } = await req('DELETE', `/admin/tournaments/${delT._id}`, { token: admin });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Delete empty tournament succeeds', async () => {
    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: { title: `Empty ${suffix}`, game: 'CODM', mode: '5v5', entryFee: 0, prizePool: 0, maxTeams: 4, status: 'open', startsAt: new Date(Date.now() + 86400000).toISOString() },
    })).json.data;
    const { status } = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Delete refunds all players', async () => {
    const balanceABefore = (await getWallet(tokenA)).balance;
    const balanceCBefore = (await getWallet(tokenC)).balance;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Refund All Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 75, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinA = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinA.status, 200);
    const joinC = await req('POST', `/tournaments/${t._id}/join`, { token: tokenC });
    assert.strictEqual(joinC.status, 200);

    assert.strictEqual((await getWallet(tokenA)).balance, balanceABefore - 75);
    assert.strictEqual((await getWallet(tokenC)).balance, balanceCBefore - 75);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const balanceAAfter = (await getWallet(tokenA)).balance;
    const balanceCAfter = (await getWallet(tokenC)).balance;
    assert.strictEqual(balanceAAfter, balanceABefore);
    assert.strictEqual(balanceCAfter, balanceCBefore);

    const wA = await getWallet(tokenA);
    const wC = await getWallet(tokenC);
    assert.ok(wA.transactions.some((tr) => tr.type === 'credit' && tr.reference === String(t._id)));
    assert.ok(wC.transactions.some((tr) => tr.type === 'credit' && tr.reference === String(t._id)));
  });
  await run(nextId() + ' Refund logs for deleted tournament', async () => {
    const w = await getWallet(tokenA);
    assert.ok(w.transactions.some((t) => t.description.includes('Refund')));
  });
  await run(nextId() + ' Non-admin cannot delete tournament', async () => {
    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: { title: `NoDel ${suffix}`, game: 'CODM', mode: '5v5', entryFee: 0, prizePool: 0, maxTeams: 4, status: 'open', startsAt: new Date(Date.now() + 86400000).toISOString() },
    })).json.data;
    const { status } = await req('DELETE', `/admin/tournaments/${t._id}`, { token: tokenA });
    assert.strictEqual(status, 403);
  });
  await run(nextId() + ' Delete non-existent tournament 404', async () => {
    const { status } = await req('DELETE', '/admin/tournaments/000000000000000000000001', { token: admin });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' Delete free tournament no wallet tx', async () => {
    const wAInitial = await getWallet(tokenA);
    const balanceInitial = wAInitial.balance;
    const txCountInitial = wAInitial.transactions.length;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Free Del Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 0, prizePool: 0,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const wAFinal = await getWallet(tokenA);
    assert.strictEqual(wAFinal.balance, balanceInitial);
    assert.strictEqual(wAFinal.transactions.length, txCountInitial);
  });
  await run(nextId() + ' Balances updated synchronously on delete', async () => {
    const beforeBalance = (await getWallet(tokenA)).balance;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Sync Del Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 60, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);
    assert.strictEqual((await getWallet(tokenA)).balance, beforeBalance - 60);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const afterBalance = (await getWallet(tokenA)).balance;
    assert.strictEqual(afterBalance, beforeBalance);
  });
  await run(nextId() + ' Deleted tournament returns 404', async () => {
    const { status } = await req('GET', `/tournaments/${delT._id}`, { token: tokenA });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' All refund logs present', async () => {
    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Logs Refund Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 80, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenC });
    assert.strictEqual(joinRes.status, 200);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const wallet = await getWallet(tokenC);
    const refundTx = wallet.transactions.find((tx) => tx.type === 'credit' && tx.reference === String(t._id));
    assert.ok(refundTx, 'Refund transaction should be present in the log');
    assert.strictEqual(refundTx.amount, 80, 'Refund transaction amount should match entry fee');
    assert.ok(refundTx.description.includes('Refund: Tournament Deleted'), 'Refund transaction description should state tournament was deleted');
  });
  await run(nextId() + ' Admin delete endpoint authorized only', async () => {
    const { status } = await req('DELETE', `/admin/tournaments/${paidT._id}`, { token: tokenB });
    assert.strictEqual(status, 403);
  });

  // ── Feature 7: Clan Management - Leaving (TC070-TC080) ──
  const clanA = (await req('POST', '/clans', {
    token: tokenA,
    body: { name: `ClanA_${suffix}`, tag: `[CA${String(suffix).slice(-2)}]`, description: 'Test', region: 'IN' },
  })).json.data;

  const memberJoin = await registerUser('Member1');
  await req('POST', `/clans/${clanA._id}/join`, { token: memberJoin.token });

  await run(nextId() + ' Member leaves clan', async () => {
    const { status } = await req('POST', `/clans/${clanA._id}/leave`, { token: memberJoin.token });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Leader blocked from leaving multi-member clan', async () => {
    await req('POST', `/clans/${clanA._id}/join`, { token: memberJoin.token });
    const { status } = await req('POST', `/clans/${clanA._id}/leave`, { token: tokenA });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Single member leader leaving disbands clan', async () => {
    await req('POST', `/clans/${clanA._id}/leave`, { token: memberJoin.token });
    const soloClan = (await req('POST', '/clans', {
      token: tokenB,
      body: { name: `SoloClan_${suffix}`, tag: `[SC${String(suffix).slice(-2)}]`, description: 'Solo', region: 'IN' },
    })).json.data;
    const { status } = await req('POST', `/clans/${soloClan._id}/leave`, { token: tokenB });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Leaving sets clan reference null', async () => {
    const me = (await req('GET', '/auth/me', { token: tokenB })).json.user;
    assert.strictEqual(me.clan, null);
  });
  await run(nextId() + ' Leader role reverts to player after disband', async () => {
    const me = (await req('GET', '/auth/me', { token: tokenB })).json.user;
    assert.strictEqual(me.role, 'player');
  });
  await run(nextId() + ' User not in clan cannot leave', async () => {
    const { status } = await req('POST', `/clans/${clanA._id}/leave`, { token: tokenC });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Member leave updates members list', async () => {
    const c = (await req('GET', `/clans/${clanA._id}`)).json.data;
    assert.ok(c.members.length >= 1);
  });
  await run(nextId() + ' Leave non-existent clan fails', async () => {
    const { status } = await req('POST', '/clans/000000000000000000000001/leave', { token: tokenA });
    assert.strictEqual(status, 404);
  });
  await run(nextId() + ' Kicked member leave redundancy fails', async () => {
    const memberK = await registerUser('MemberK');
    const joinRes = await req('POST', `/clans/${clanA._id}/join`, { token: memberK.token });
    assert.strictEqual(joinRes.status, 200);

    const kickRes = await req('POST', `/clans/${clanA._id}/kick/${memberK.user.id}`, { token: tokenA });
    assert.strictEqual(kickRes.status, 200);

    const leaveRes = await req('POST', `/clans/${clanA._id}/leave`, { token: memberK.token });
    assert.strictEqual(leaveRes.status, 400);
  });
  await run(nextId() + ' Disbanded clan not accessible', async () => {
    const leader = await registerUser('DisbandL');
    const clanRes = await req('POST', '/clans', {
      token: leader.token,
      body: { name: `DisbandClan_${suffix}`, tag: `[DC${String(suffix).slice(-2)}]`, description: 'Disband test', region: 'IN' }
    });
    assert.strictEqual(clanRes.status, 201);
    const tempClan = clanRes.json.data;

    const disbandRes = await req('DELETE', `/clans/${tempClan._id}`, { token: leader.token });
    assert.strictEqual(disbandRes.status, 200);

    const getRes = await req('GET', `/clans/${tempClan._id}`);
    assert.strictEqual(getRes.status, 404);
  });
  await run(nextId() + ' Rejoin after leave succeeds', async () => {
    await Clan.findByIdAndUpdate(clanA._id, { recruiting: true });
    const { status } = await req('POST', `/clans/${clanA._id}/join`, { token: tokenC });
    assert.strictEqual(status, 200);
  });

  // ── Feature 8: Clan Leadership Transfer (TC081-TC091) ──
  const xferLeader = await registerUser('XferLead');
  const xferClanRes = await req('POST', '/clans', {
    token: xferLeader.token,
    body: { name: `XferClan_${suffix}`, tag: `[XC${String(suffix).slice(-2)}]`, description: 'Xfer', region: 'IN' },
  });
  assert.strictEqual(xferClanRes.status, 201, xferClanRes.json.message || 'xfer clan create failed');
  const xferClan = xferClanRes.json.data;
  const xferMember = await registerUser('XferMem');
  await req('POST', `/clans/${xferClan._id}/join`, { token: xferMember.token });

  await run(nextId() + ' Transfer leadership succeeds', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferLeader.token,
      body: { newLeaderId: xferMember.user.id },
    });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' New leader role clan_leader', async () => {
    const me = (await req('GET', '/auth/me', { token: xferMember.token })).json.user;
    assert.strictEqual(me.role, 'clan_leader');
  });
  await run(nextId() + ' Old leader role player', async () => {
    const me = (await req('GET', '/auth/me', { token: xferLeader.token })).json.user;
    assert.strictEqual(me.role, 'player');
  });
  await run(nextId() + ' Clan leader field updated', async () => {
    const c = (await req('GET', `/clans/${xferClan._id}`)).json.data;
    assert.strictEqual(String(c.leader._id || c.leader), String(xferMember.user.id));
  });
  await run(nextId() + ' Transfer to non-member fails', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferMember.token,
      body: { newLeaderId: userC.user.id },
    });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Non-leader transfer fails 403', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: tokenA,
      body: { newLeaderId: userC.user.id },
    });
    assert.strictEqual(status, 403);
  });
  await run(nextId() + ' Transfer to self fails', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferMember.token,
      body: { newLeaderId: xferMember.user.id },
    });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Transfer to non-existent user fails', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferMember.token,
      body: { newLeaderId: '000000000000000000000001' },
    });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Transfer invalid ID format fails', async () => {
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferMember.token,
      body: { newLeaderId: 'not-an-id' },
    });
    assert.strictEqual(status, 400);
  });
  await run(nextId() + ' Transfer to banned user fails', async () => {
    await User.findByIdAndUpdate(userC.user.id, { banned: true });
    const { status } = await req('POST', `/clans/${xferClan._id}/transfer-leadership`, {
      token: xferMember.token,
      body: { newLeaderId: userC.user.id },
    });
    assert.ok(status === 400 || status === 403);
    await User.findByIdAndUpdate(userC.user.id, { banned: false });
  });
  await run(nextId() + ' Transfer in non-existent clan fails', async () => {
    const { status } = await req('POST', '/clans/000000000000000000000001/transfer-leadership', {
      token: xferMember.token,
      body: { newLeaderId: userA.user.id },
    });
    assert.strictEqual(status, 404);
  });

  // ── Feature 9: Chat & Messaging (TC092-TC104) ──
  await run(nextId() + ' Send direct message', async () => {
    const { status } = await req('POST', '/messages', {
      token: tokenA,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'Hello from A' },
    });
    assert.strictEqual(status, 201);
  });
  await run(nextId() + ' Retrieve DM history', async () => {
    const { status, json } = await req('GET', `/messages/dm/${userB.user.id}`, { token: tokenA });
    assert.strictEqual(status, 200);
    assert.ok(json.data.length >= 1);
  });
  await run(nextId() + ' First contact creates request channel', async () => {
    const chatUser = await registerUser('ChatNew');
    await req('POST', '/messages', {
      token: chatUser.token,
      body: { recipientId: userA.user.id, channel: 'dm', content: 'Hi request' },
    });
    const { json } = await req('GET', '/messages/channels', { token: tokenA });
    const partner = json.data.find((p) => String(p._id) === String(chatUser.user.id));
    assert.ok(partner);
    assert.strictEqual(partner.isRequest, true);
    assert.strictEqual(partner.isAccepted, false);
  });
  await run(nextId() + ' Message unread before accept', async () => {
    const recipient = await registerUser('MsgUnread');
    const sendRes = await req('POST', '/messages', {
      token: tokenA,
      body: { recipientId: recipient.user.id, channel: 'dm', content: 'unread before accept' }
    });
    assert.strictEqual(sendRes.status, 201);
    const recipientToken = (await login(recipient.email, recipient.password)).token;
    const historyRes = await req('GET', `/messages/dm/${userA.user.id}`, { token: recipientToken });
    assert.strictEqual(historyRes.status, 200);
    assert.ok(historyRes.json.data.length > 0, 'Should have received the message');
    const msg = historyRes.json.data.find((m) => String(m.sender._id || m.sender) === String(userA.user.id));
    assert.ok(msg, 'Message from User A should be in history');
    assert.strictEqual(msg.read, false, 'Message should remain unread because request is not accepted');
  });
  await run(nextId() + ' Accept chat request', async () => {
    const chatUser = await registerUser('AcceptMe');
    await req('POST', '/messages', { token: chatUser.token, body: { recipientId: userB.user.id, channel: 'dm', content: 'accept pls' } });
    const { status } = await req('POST', `/messages/accept/${chatUser.user.id}`, { token: tokenB });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Accept sets isAccepted true', async () => {
    const chatUser = await registerUser('Accepted');
    await req('POST', '/messages', { token: chatUser.token, body: { recipientId: userC.user.id, channel: 'dm', content: 'yo' } });
    await req('POST', `/messages/accept/${chatUser.user.id}`, { token: tokenC });
    const { json } = await req('GET', '/messages/channels', { token: tokenC });
    const partner = json.data.find((p) => String(p._id) === String(chatUser.user.id));
    assert.ok(partner.isAccepted);
    assert.strictEqual(partner.isRequest, false);
  });
  await run(nextId() + ' Hide chat request', async () => {
    const chatUser = await registerUser('HideMe');
    await req('POST', '/messages', { token: chatUser.token, body: { recipientId: userA.user.id, channel: 'dm', content: 'hide me' } });
    const { status } = await req('POST', `/messages/hide/${chatUser.user.id}`, { token: tokenA });
    assert.strictEqual(status, 200);
  });
  await run(nextId() + ' Hide sets isIgnored true', async () => {
    const chatUser = await registerUser('Ignored');
    await req('POST', '/messages', { token: chatUser.token, body: { recipientId: userB.user.id, channel: 'dm', content: 'ignored' } });
    await req('POST', `/messages/hide/${chatUser.user.id}`, { token: tokenB });
    const { json } = await req('GET', '/messages/channels', { token: tokenB });
    const partner = json.data.find((p) => String(p._id) === String(chatUser.user.id));
    assert.ok(partner.isIgnored);
  });
  await run(nextId() + ' Messages not read before accept', async () => {
    const sender = await registerUser('SenderX');
    await req('POST', '/messages', { token: sender.token, body: { recipientId: userA.user.id, channel: 'dm', content: 'unread test' } });
    const { json } = await req('GET', `/messages/dm/${sender.user.id}`, { token: tokenA });
    const unread = json.data.filter((m) => String(m.sender._id || m.sender) === String(sender.user.id) && !m.read);
    assert.ok(unread.length >= 1);
  });
  await run(nextId() + ' Messages marked read on accept', async () => {
    const sender = await registerUser('ReadOnAccept');
    await req('POST', '/messages', { token: sender.token, body: { recipientId: userB.user.id, channel: 'dm', content: 'read on accept' } });
    await req('POST', `/messages/accept/${sender.user.id}`, { token: tokenB });
    const { json } = await req('GET', `/messages/dm/${sender.user.id}`, { token: tokenB });
    assert.ok(json.data.every((m) => m.read !== false || String(m.sender._id || m.sender) === String(userB.user.id)));
  });
  await run(nextId() + ' Blocked user cannot send messages', async () => {
    await req('POST', `/messages/block/${userB.user.id}`, { token: tokenA });
    const { status } = await req('POST', '/messages', {
      token: tokenA,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'blocked send' },
    });
    assert.strictEqual(status, 400);
    await req('POST', `/messages/block/${userB.user.id}`, { token: tokenA });
  });
  await run(nextId() + ' Blocked recipient rejects sender', async () => {
    await req('POST', `/messages/block/${userA.user.id}`, { token: tokenB });
    const { status } = await req('POST', '/messages', {
      token: tokenA,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'they blocked me' },
    });
    assert.strictEqual(status, 400);
    await req('POST', `/messages/block/${userA.user.id}`, { token: tokenB });
  });
  await run(nextId() + ' Messages persist across sessions', async () => {
    const { json } = await req('GET', `/messages/dm/${userB.user.id}`, { token: tokenA });
    assert.ok(json.data.length >= 1);
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    assert.ok(db.messages.length >= 1);
  });

  await run(nextId() + ' Profanity block & warning increment', async () => {
    const badUser = await registerUser('BadUser');
    const { status, json } = await req('POST', '/messages', {
      token: badUser.token,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'You are a chutiya and a bastard' }
    });
    assert.strictEqual(status, 400);
    assert.ok(json.violation);
    assert.strictEqual(json.violation.warningNumber, 1);
    assert.strictEqual(json.violation.isBanned, false);
  });

  await run(nextId() + ' Repeated warnings lead to user mute and review', async () => {
    const badUser = await registerUser('Spammer');
    // Warning 1
    let res = await req('POST', '/messages', {
      token: badUser.token,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'badword chutiya' }
    });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.json.violation.warningNumber, 1);
    
    // Warning 2 -> Muted for 24h
    res = await req('POST', '/messages', {
      token: badUser.token,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'another badword bhenchod' }
    });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.json.violation.warningNumber, 2);
    assert.ok(res.json.message.includes('muted'));

    // Try sending another message while muted (should get 403)
    res = await req('POST', '/messages', {
      token: badUser.token,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'hello' }
    });
    assert.strictEqual(res.status, 403);
  });

  await run(nextId() + ' Image link block & warning increment', async () => {
    const badUser = await registerUser('ImagePoster');
    const { status, json } = await req('POST', '/messages', {
      token: badUser.token,
      body: { recipientId: userB.user.id, channel: 'dm', content: 'Check this out: http://example.com/explicit.jpg' }
    });
    assert.strictEqual(status, 400);
    assert.strictEqual(json.violation.type, '18+_image');
    assert.strictEqual(json.violation.warningNumber, 1);
  });

  await run(nextId() + ' Concurrent forget password requests', async () => {
    const user1 = await registerUser('ConcFP1');
    const user2 = await registerUser('ConcFP2');
    const [res1, res2] = await Promise.all([
      req('POST', '/auth/forgot-password', { body: { email: user1.email } }),
      req('POST', '/auth/forgot-password', { body: { email: user2.email } })
    ]);
    assert.strictEqual(res1.status, 200);
    assert.strictEqual(res2.status, 200);
    assert.ok(res1.json.resetCode);
    assert.ok(res2.json.resetCode);
    assert.notStrictEqual(res1.json.resetCode, res2.json.resetCode);
  });

  await run(nextId() + ' Concurrent registration mobile OTP generation', async () => {
    const phone1 = '+919999999991';
    const phone2 = '+919999999992';
    const [res1, res2] = await Promise.all([
      req('POST', '/auth/register/send-mobile-otp', { body: { phone: phone1, username: 'userotp1' } }),
      req('POST', '/auth/register/send-mobile-otp', { body: { phone: phone2, username: 'userotp2' } })
    ]);
    assert.strictEqual(res1.status, 200);
    assert.strictEqual(res2.status, 200);
  });

  await run(nextId() + ' Ban appeal submission and resolution', async () => {
    const badUser = await registerUser('AppealingUser');
    // Manually set user as banned to test appeal
    const User = require('../models/User');
    await User.findByIdAndUpdate(badUser.user.id, { banned: true, bannedReason: 'Manual ban for appeal testing' });

    // Submit appeal
    const appealRes = await req('POST', '/auth/appeal', {
      body: { username: badUser.username, password: badUser.password, reason: 'I am sorry and will comply with rules' }
    });
    assert.strictEqual(appealRes.status, 201);
    const appealId = appealRes.json.appeal._id || appealRes.json.appeal.id;
    assert.ok(appealId);

    // Duplicate appeal fails
    const dupRes = await req('POST', '/auth/appeal', {
      body: { username: badUser.username, password: badUser.password, reason: 'Please unban' }
    });
    assert.strictEqual(dupRes.status, 400);

    // List appeals as admin
    const listRes = await req('GET', '/admin/appeals', { token: admin });
    assert.strictEqual(listRes.status, 200);
    const found = listRes.json.data.find(a => String(a._id || a.id) === String(appealId));
    assert.ok(found);

    // Resolve appeal
    const resolveRes = await req('PATCH', `/admin/appeals/${appealId}`, {
      token: admin,
      body: { action: 'APPROVE', notes: 'Allowed back for first strike appeal.' }
    });
    assert.strictEqual(resolveRes.status, 200);

    // Verify user is reinstated and unbanned
    const loginRes = await req('POST', '/auth/login', {
      body: { identifier: badUser.email, password: badUser.password }
    });
    assert.strictEqual(loginRes.status, 200);
  });

  await run(nextId() + ' Secure tournament lobby details set and fetch', async () => {
    // Use admin token (admin has host/admin permissions)
    const User = require('../models/User');
    const hostUser = await registerUser('LobbyHost');
    await User.findByIdAndUpdate(hostUser.user.id, { role: 'host' });
    const hostLogin = await login(hostUser.email, hostUser.password);
    const hToken = hostLogin.token;

    // Create tournament
    const tRes = await req('POST', '/tournaments', {
      token: hToken,
      body: {
        title: 'Cyber Lobby Battle',
        game: 'CODM',
        mode: '5v5 MP',
        entryFee: 0,
        prizePool: 1000,
        maxTeams: 8,
        startsAt: new Date(Date.now() + 3600000).toISOString()
      }
    });
    assert.strictEqual(tRes.status, 201);
    const tId = tRes.json.data._id || tRes.json.data.id;
    assert.ok(tId);

    // Set secure lobby details
    const setRes = await req('POST', `/tournaments/${tId}/lobby`, {
      token: hToken,
      body: { roomId: 'CYBER-ROOM-99', roomPassword: 'DECRYPT-ME-123' }
    });
    assert.strictEqual(setRes.status, 200);
    const lobbyToken = setRes.json.token;
    assert.ok(lobbyToken);

    // Fetch without token fails
    const failRes = await req('GET', `/tournaments/${tId}/lobby`, { token: hToken });
    assert.strictEqual(failRes.status, 401);

    // Fetch with correct token decrypts successfully
    const getRes = await req('GET', `/tournaments/${tId}/lobby?token=${lobbyToken}`, { token: hToken });
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.json.roomId, 'CYBER-ROOM-99');
    assert.strictEqual(getRes.json.roomPassword, 'DECRYPT-ME-123');
  });

  await run(nextId() + ' Token blacklist on logout', async () => {
    const logoutRes = await req('POST', '/auth/logout', { token: tokenA });
    assert.strictEqual(logoutRes.status, 200);
    assert.strictEqual(logoutRes.json.success, true);

    const profileRes = await req('GET', '/auth/me', { token: tokenA });
    assert.strictEqual(profileRes.status, 401);
  });

  await run(nextId() + ' Admin audit logging and transaction check', async () => {
    // 1. Check sending money
    const recipient = await registerUser('AuditMoneyUser');
    const sendRes = await req('POST', '/admin/payments/send-money', {
      token: admin,
      body: { userId: recipient.user.id, amount: 250, description: 'Tournament Prize' }
    });
    assert.strictEqual(sendRes.status, 200);

    const User = require('../models/User');
    const updatedUser = await User.findById(recipient.user.id);
    assert.strictEqual(updatedUser.walletBalance, 250);

    // Check that AdminAuditLog contains a log for SEND_MONEY
    const { AdminAuditLog } = require('../models/index');
    const logs = await AdminAuditLog.find({ admin: adminUser.user.id }).sort({ createdAt: -1 });
    const sendMoneyLog = logs.find(l => l.action === 'SEND_MONEY' && String(l.targetId) === String(recipient.user.id));
    assert.ok(sendMoneyLog);
    assert.ok(sendMoneyLog.details.includes('250'));
  });

  await run(nextId() + ' Dynamic ICE / TURN server credentials endpoint', async () => {
    // Test with no TURN_SECRET set (fallback mode)
    let res = await req('GET', '/users/ice-servers', { token: tokenB });
    assert.strictEqual(res.status, 200);
    assert.ok(res.json.iceServers.length >= 4); // STUNs + fallback TURN
    const fallbackTurn = res.json.iceServers.find(s => Array.isArray(s.urls) ? s.urls.some(url => url.includes('turn.arenaxgamingworld.com')) : s.urls.includes('turn.arenaxgamingworld.com'));
    assert.ok(fallbackTurn);
    assert.strictEqual(fallbackTurn.username, 'arenax_user');
    assert.strictEqual(fallbackTurn.credential, 'arenax_secure_turn_password_2026');

    // Test with TURN_SECRET set
    process.env.TURN_SECRET = 'super_secret_webrtc_turn_key_2026';
    res = await req('GET', '/users/ice-servers', { token: tokenB });
    assert.strictEqual(res.status, 200);
    const dynamicTurn = res.json.iceServers.find(s => Array.isArray(s.urls) ? s.urls.some(url => url.includes('turn.arenaxgamingworld.com')) : s.urls.includes('turn.arenaxgamingworld.com'));
    assert.ok(dynamicTurn);
    assert.ok(dynamicTurn.username.startsWith(Math.floor(Date.now() / 1000).toString().substring(0, 5)));
    assert.ok(dynamicTurn.credential);
    delete process.env.TURN_SECRET; // clean up
  });

  await run(nextId() + ' Transactional payment approval & audit', async () => {
    const depositUser = await registerUser('TxDepositUser');
    const { PaymentRequest } = require('../models/index');
    
    // Create pending payment request
    const payment = await PaymentRequest.create({
      user: depositUser.user.id,
      amount: 500,
      type: 'deposit',
      status: 'pending',
      reference: 'UPI_123_TX_DEPOSIT'
    });

    // Approve the payment request
    const approveRes = await req('POST', `/admin/payments/${payment._id}/approve`, {
      token: admin,
      body: { note: 'Approved UPI payment' }
    });
    assert.strictEqual(approveRes.status, 200);

    const User = require('../models/User');
    const updatedUser = await User.findById(depositUser.user.id);
    assert.strictEqual(updatedUser.walletBalance, 500);

    // Verify AdminAuditLog entry
    const { AdminAuditLog } = require('../models/index');
    const audit = await AdminAuditLog.findOne({ action: 'APPROVE_PAYMENT', targetId: payment._id.toString() });
    assert.ok(audit);
    assert.ok(audit.details.includes('deposit'));
    assert.ok(audit.details.includes('500'));
  });

  await run(nextId() + ' Transactional payment rejection & audit', async () => {
    const withdrawUser = await registerUser('TxWithdrawUser');
    const { PaymentRequest } = require('../models/index');
    
    // Create pending payment request
    const payment = await PaymentRequest.create({
      user: withdrawUser.user.id,
      amount: 300,
      type: 'withdraw',
      status: 'pending',
      reference: 'BANK_123_TX_WITHDRAW'
    });

    // Reject the payment request
    const rejectRes = await req('POST', `/admin/payments/${payment._id}/reject`, {
      token: admin,
      body: { note: 'Rejected bank transfer' }
    });
    assert.strictEqual(rejectRes.status, 200);

    // Since it was pending withdraw, rejecting it refunds the wallet (held during withdraw request creation)
    const User = require('../models/User');
    const updatedUser = await User.findById(withdrawUser.user.id);
    assert.strictEqual(updatedUser.walletBalance, 300);

    // Verify AdminAuditLog entry
    const { AdminAuditLog } = require('../models/index');
    const audit = await AdminAuditLog.findOne({ action: 'REJECT_PAYMENT', targetId: payment._id.toString() });
    assert.ok(audit);
    assert.ok(audit.details.includes('withdraw'));
    assert.ok(audit.details.includes('300'));
  });

  // ── Feature 10: 1:1 and Group Calling (TC105-TC112) ──
  let activeCallId;
  await run(nextId() + ' Initiate 1:1 call between User B and User C', async () => {
    const { status, json } = await req('POST', `/messages/dm/${userC.user.id}/call/initiate`, {
      token: tokenB,
      body: { type: 'video' }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
    assert.ok(json.data.callId);
    activeCallId = json.data.callId;
  });

  await run(nextId() + ' Accept 1:1 call from User B', async () => {
    const { status, json } = await req('POST', `/messages/dm/${userB.user.id}/call/accept`, {
      token: tokenC,
      body: { callId: activeCallId }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
  });

  await run(nextId() + ' Decline 1:1 call from User B', async () => {
    // Initiate another call first
    const initRes = await req('POST', `/messages/dm/${userC.user.id}/call/initiate`, {
      token: tokenB,
      body: { type: 'voice' }
    });
    assert.strictEqual(initRes.status, 200);
    const newCallId = initRes.json.data.callId;

    const { status, json } = await req('POST', `/messages/dm/${userB.user.id}/call/decline`, {
      token: tokenC,
      body: { callId: newCallId }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
  });

  await run(nextId() + ' End 1:1 call between User B and User C', async () => {
    const { status, json } = await req('POST', `/messages/dm/${userC.user.id}/call/end`, {
      token: tokenB,
      body: { callId: activeCallId }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
  });

  let testGroupId;
  await run(nextId() + ' Create group chat and initiate group call', async () => {
    const groupRes = await req('POST', '/groups', {
      token: tokenB,
      body: { name: 'Calling Test Group' }
    });
    assert.strictEqual(groupRes.status, 201);
    testGroupId = groupRes.json.group._id;
    assert.ok(testGroupId);

    const callRes = await req('POST', `/groups/${testGroupId}/call/initiate`, {
      token: tokenB,
      body: { type: 'video' }
    });
    assert.strictEqual(callRes.status, 200);
    assert.ok(callRes.json.success);
    assert.ok(callRes.json.data.activeCall);
  });

  await run(nextId() + ' Join group call', async () => {
    // Join the group first
    const group = await require('../models/GroupChat').findById(testGroupId);
    group.members.push(userC.user.id);
    await group.save();

    const { status, json } = await req('POST', `/groups/${testGroupId}/call/join`, {
      token: tokenC
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
    assert.ok(json.data.activeCall.participants.includes(userC.user.id.toString()));
  });

  await run(nextId() + ' Leave group call', async () => {
    const { status, json } = await req('POST', `/groups/${testGroupId}/call/leave`, {
      token: tokenC
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
    // Since User C leaves, User B is still in the call, so the call does not end yet
    assert.ok(json.data.activeCall);
    assert.ok(!json.data.activeCall.participants.includes(userC.user.id.toString()));
  });

  await run(nextId() + ' End group call', async () => {
    const { status, json } = await req('POST', `/groups/${testGroupId}/call/end`, {
      token: tokenB
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);

    // Verify group activeCall is cleared
    const group = await require('../models/GroupChat').findById(testGroupId);
    assert.ok(!group.activeCall || !group.activeCall.id);
  });

  let escalatedGroupId;
  await run(nextId() + ' Escalate 1:1 call to group call', async () => {
    // Initiate active 1:1 call between User B and User C
    const initRes = await req('POST', `/messages/dm/${userC.user.id}/call/initiate`, {
      token: tokenB,
      body: { type: 'voice' }
    });
    assert.strictEqual(initRes.status, 200);
    const callId = initRes.json.callId;

    // Escalate the call by adding User A
    const { status, json } = await req('POST', '/messages/call/add-user', {
      token: tokenB,
      body: { callId, recipientId: userC.user.id, addUserId: userA.user.id }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);
    assert.ok(json.groupId);
    escalatedGroupId = json.groupId;

    // Verify group has 3 members and active call has 3 participants
    const group = await require('../models/GroupChat').findById(json.groupId);
    assert.strictEqual(group.members.length, 3);
    assert.strictEqual(group.activeCall.participants.length, 3);
    assert.ok(group.activeCall.participants.includes(userA.user.id.toString()));
    assert.ok(group.activeCall.participants.includes(userB.user.id.toString()));
    assert.ok(group.activeCall.participants.includes(userC.user.id.toString()));
  });

  await run(nextId() + ' Add User to active group call (4th participant)', async () => {
    const { status, json } = await req('POST', `/groups/${escalatedGroupId}/call/add-user`, {
      token: tokenB,
      body: { addUserId: adminUser.user.id }
    });
    assert.strictEqual(status, 200);
    assert.ok(json.success);

    // Verify group has 4 members and active call has 4 participants
    const group = await require('../models/GroupChat').findById(escalatedGroupId);
    assert.strictEqual(group.members.length, 4);
    assert.strictEqual(group.activeCall.participants.length, 4);
    assert.ok(group.activeCall.participants.includes(adminUser.user.id.toString()));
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
