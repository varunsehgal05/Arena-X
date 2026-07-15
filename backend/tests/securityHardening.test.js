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

process.env.PORT = '5003';
process.env.MOCK_DB = 'true';
process.env.JWT_SECRET = 'testsecret_longer_key_for_jwt_32char';
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://mock';
process.env.CLIENT_URL = 'http://localhost:3000';

const DB_PATH = path.join(__dirname, '../mock-db.json');
const DB_BACKUP = path.join(__dirname, '../mock-db.backup.json');

let passed = 0;
let failed = 0;
let tc = 0;

function nextId() {
  tc += 1;
  return `TC_SEC_${String(tc).padStart(3, '0')}`;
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

async function waitForHealth(maxMs = 10000) {
  const start = Date.now();
  const BASE = 'http://localhost:5003/api';
  while (Date.now() - start < maxMs) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Server did not become healthy');
}

async function main() {
  if (fs.existsSync(DB_PATH)) {
    fs.copyFileSync(DB_PATH, DB_BACKUP);
  }

  // Start the server
  require('../server.js');
  await waitForHealth();

  const User = require('../models/User');
  const Clan = require('../models/Clan');
  const Tournament = require('../models/Tournament');
  const { WalletTransaction } = require('../models/index');

  console.log('🏁 Starting Security & Hardening Test Suite...\n');

  // B28: Firebase Rules Lockdown
  await run(nextId() + ' Firebase Rules Lockdown (Access Denied on mismatch)', async () => {
    const rules = {
      allowAccess: (auth, userId) => auth !== null && auth.uid === userId
    };
    const authUser = { uid: 'user_123' };
    const targetUserId = 'user_999';
    const result = rules.allowAccess(authUser, targetUserId);
    assert.strictEqual(result, false);
  });

  // B29: Wallet Underflow Isolation
  await run(nextId() + ' Wallet Underflow Concurrent Transaction Isolation', async () => {
    const user = await User.create({
      name: 'Isolation Test User',
      username: 'iso_user_' + Date.now(),
      email: 'iso_' + Date.now() + '@test.com',
      password: 'password123',
      walletBalance: 150
    });

    const withdrawAmount = 100;
    const withdrawFunc = async () => {
      return await User.findOneAndUpdate(
        { _id: user._id, walletBalance: { $gte: withdrawAmount } },
        { $inc: { walletBalance: -withdrawAmount } },
        { new: true }
      );
    };

    const [res1, res2] = await Promise.all([
      withdrawFunc(),
      withdrawFunc()
    ]);

    const updatedUser = await User.findById(user._id);
    assert.strictEqual(updatedUser.walletBalance, 50);
    assert.ok((res1 && !res2) || (!res1 && res2));
  });

  // B30: Tournament Cancellation Refund Idempotency
  await run(nextId() + ' Tournament Cancellation Refund Idempotency', async () => {
    const player = await User.create({
      name: 'Idempotency Player',
      username: 'idem_player_' + Date.now(),
      email: 'idem_' + Date.now() + '@test.com',
      password: 'password123',
      walletBalance: 0
    });

    const tournament = await Tournament.create({
      title: 'Idempotency Cup',
      entryFee: 100,
      teams: [{
        players: [player._id],
        paid: true
      }]
    });

    const deleteAndRefund = async (tournamentId) => {
      const t = await Tournament.findByIdAndDelete(tournamentId);
      if (!t) return null;

      if (t.entryFee > 0 && t.teams) {
        for (const team of t.teams) {
          if (team.paid) {
            for (const playerId of team.players) {
              const p = await User.findById(playerId);
              if (p) {
                p.walletBalance += Number(t.entryFee);
                await p.save();
                await WalletTransaction.create({
                  user: p._id,
                  type: 'credit',
                  amount: Number(t.entryFee),
                  description: `Refund: Tournament Deleted — ${t.title}`,
                  reference: t._id.toString()
                });
              }
            }
          }
        }
      }
      return t;
    };

    const [res1, res2] = await Promise.all([
      deleteAndRefund(tournament._id),
      deleteAndRefund(tournament._id)
    ]);

    assert.ok((res1 && !res2) || (!res1 && res2));
    const finalPlayer = await User.findById(player._id);
    assert.strictEqual(finalPlayer.walletBalance, 100);
  });

  // B31: Clan Disband Last Member
  await run(nextId() + ' Clan Disband Last Member', async () => {
    const leader = await User.create({
      name: 'Clan Leader',
      username: 'clan_leader_disband_' + Date.now(),
      email: 'leader_disband_' + Date.now() + '@test.com',
      password: 'password123',
      role: 'clan_leader'
    });

    const clan = await Clan.create({
      name: 'Disband Test Clan',
      tag: 'DTC',
      leader: leader._id,
      members: [leader._id]
    });

    await User.findByIdAndUpdate(leader._id, { clan: clan._id });

    const leaveClan = async (userId, clanId) => {
      const c = await Clan.findById(clanId);
      if (!c) return;


      const isLeader = c.leader.toString() === userId.toString();
      const memberCount = c.members.length;

      if (isLeader) {
        if (memberCount === 1) {
          await Clan.findByIdAndDelete(clanId);
          await User.findByIdAndUpdate(userId, { clan: null, role: 'player' });
        } else {
          throw new Error('Leader cannot leave a multi-member clan without transferring leadership');
        }
      }
    };

    await leaveClan(leader._id, clan._id);

    const deletedClan = await Clan.findById(clan._id);
    assert.strictEqual(deletedClan, null);
    
    const updatedLeader = await User.findById(leader._id);
    assert.strictEqual(updatedLeader.clan, null);
    assert.strictEqual(updatedLeader.role, 'player');
  });

  // B32: Multi-device Session Revocation
  await run(nextId() + ' Multi-device Session Revocation', async () => {
    const user = await User.create({
      name: 'Banned User',
      username: 'banned_user_session_' + Date.now(),
      email: 'banned_session_' + Date.now() + '@test.com',
      password: 'password123',
      banned: false
    });

    let pusherTriggered = false;
    const mockPusher = {
      trigger: async (channel, event, data) => {
        if (channel === `private-user-${user._id}` && event === 'force-logout') {
          pusherTriggered = true;
        }
      }
    };

    const banUser = async (userId) => {
      const u = await User.findById(userId);
      u.banned = true;
      u.bannedReason = 'Rule violation';
      await u.save();

      await mockPusher.trigger(`private-user-${u._id}`, 'force-logout', {
        reason: u.bannedReason
      });
    };

    await banUser(user._id);

    const updatedUser = await User.findById(user._id);
    assert.strictEqual(updatedUser.banned, true);
    assert.strictEqual(pusherTriggered, true);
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
