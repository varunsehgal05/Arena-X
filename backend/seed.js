require('dotenv').config();
const path = require('path');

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

const mongoose = require('mongoose');
const User = require('./models/User');
const Clan = require('./models/Clan');
const Tournament = require('./models/Tournament');
const { Scrim, Report, Leaderboard, Message, RecruitmentPost } = require('./models/index');

const seedData = async (options = {}) => {
  try {
    // Only connect if not already connected (e.g. when called from admin endpoint)
    if (mongoose.connection.readyState !== 1) {
      const mongoUri = process.env.MONGO_URI;
      if (!mongoUri || mongoUri.includes('<db_username>')) {
        console.error('❌ Error: Please configure a valid MONGO_URI in your .env file before running seeders.');
        if (require.main === module) {
          process.exit(1);
        }
        throw new Error('Invalid MONGO_URI');
      }
      console.log('🔄 Connecting to MongoDB to seed database...');
      await mongoose.connect(mongoUri);
      console.log('✅ Connected.');
    } else {
      console.log('✅ Using existing MongoDB connection.');
    }

    const force = options.force || process.argv.includes('--force');
    if (!force) {
      const userCount = await User.countDocuments({});
      if (userCount > 0) {
        console.log(`🌱 Database already has ${userCount} users. Skipping seeder. Use --force to override.`);
        if (require.main === module) {
          process.exit(0);
        }
        return;
      }
    }

    // ── Clear ALL existing data ──
    console.log('🗑️ Cleaning ALL collections...');
    // Wait for db to be available
    let db = mongoose.connection.db;
    if (!db) {
      // Mongoose 7+: wait for connection to fully initialize
      await new Promise(resolve => setTimeout(resolve, 1000));
      db = mongoose.connection.db;
    }
    if (!db && mongoose.connection.client) {
      db = mongoose.connection.client.db('arenax');
    }
    if (!db) {
      throw new Error('Could not access MongoDB database object');
    }
    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      try {
        await db.collection(col.name).deleteMany({});
        console.log(`   ✓ Cleared: ${col.name}`);
      } catch (err) {
        console.log(`   ⚠ Could not clear ${col.name}: ${err.message}`);
      }
    }

    // ── Create 4 accounts ──
    console.log('🌱 Seeding Users (4 accounts)...');

    const ownerUser = await User.create({
      name: 'Arena X Owner',
      username: 'arenax_owner',
      tag: '#OWN3RX',
      email: 'arenaxgamingworld@gmail.com',
      password: 'V@run2Sehgal05!',
      role: 'owner',
      level: 99,
      xp: 50000,
      reputation: 100,
      walletBalance: 5000,
      region: 'IN',
      playstyle: 'Strategic',
      verified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    console.log('   ✓ Owner: arenaxgamingworld@gmail.com (wallet: ₹5000)');

    const adminUser = await User.create({
      name: 'Varun Sehgal',
      username: 'varun_admin',
      tag: '#ADM1NX',
      email: 'varun.sehgal02@gmail.com',
      password: 'V@run2Sehgal05!',
      role: 'admin',
      level: 50,
      xp: 10000,
      reputation: 95,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Aggressive',
      verified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    console.log('   ✓ Admin: varun.sehgal02@gmail.com (wallet: ₹0)');

    const testPlayer1 = await User.create({
      name: 'Test Player One',
      username: 'test_player1',
      tag: '#TST001',
      email: 'testplayer1@arenax.gg',
      password: 'V@run2Sehgal05!',
      role: 'player',
      level: 1,
      xp: 0,
      reputation: 50,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Casual',
      isEmailVerified: true,
    });
    console.log('   ✓ Test Player 1: testplayer1@arenax.gg (wallet: ₹0)');

    const testPlayer2 = await User.create({
      name: 'Test Player Two',
      username: 'test_player2',
      tag: '#TST002',
      email: 'testplayer2@arenax.gg',
      password: 'V@run2Sehgal05!',
      role: 'player',
      level: 1,
      xp: 0,
      reputation: 50,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Competitive',
      isEmailVerified: true,
    });
    console.log('   ✓ Test Player 2: testplayer2@arenax.gg (wallet: ₹0)');

    // ── Update PrismaMockDb for frontend Prisma compatibility ──
    console.log('\n🔄 Syncing PrismaMockDb for frontend...');
    const prismaMockData = {
      users: [ownerUser, adminUser, testPlayer1, testPlayer2].map(u => ({
        id: u._id.toString(),
        name: u.name,
        username: u.username,
        tag: u.tag,
        email: u.email,
        password: u.password,
        role: u.role.toUpperCase(),
        registrationStatus: 'COMPLETE',
        avatar: u.avatar || '',
        region: u.region,
        playstyle: u.playstyle || '',
        status: 'ONLINE',
        level: u.level,
        xp: u.xp,
        reputation: u.reputation,
        wins: 0, losses: 0, tournaments: 0, earnings: 0,
        teamsLeft: 0, bansReceived: 0, reportsAgainst: 0, tournamentsForfeited: 0, warnings: 0,
        isEmailVerified: u.isEmailVerified || false,
        isPhoneVerified: u.isPhoneVerified || false,
        verified: u.verified || false,
        twoFactorEnabled: false,
        loginAttempts: 0,
        banned: false,
        creatorStatus: 'NONE',
        isCreator: false,
        pfpApprovalStatus: 'approved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      wallets: [
        { id: 'wallet_' + ownerUser._id, userId: ownerUser._id.toString(), balance: '5000.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'wallet_' + adminUser._id, userId: adminUser._id.toString(), balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'wallet_' + testPlayer1._id, userId: testPlayer1._id.toString(), balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'wallet_' + testPlayer2._id, userId: testPlayer2._id.toString(), balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      ],
      tournaments: [],
      tournamentTeams: [],
      matchs: [],
      transactions: [],
      deposits: [],
      withdrawals: [],
      otps: [],
      refreshTokens: [],
      devices: [],
      notifications: [],
      gameProfiles: [],
      achievements: [],
      messages: [],
      chats: [],
      clans: [],
      clanMembers: [],
      communitys: [],
      communityMembers: [],
      posts: [],
      likes: [],
      comments: [],
      clips: [],
      clipReactions: [],
      clipReports: [],
      scrims: [],
      reports: [],
      leaderboards: [],
      recruitmentPosts: [],
      auditLogs: [],
      chatViolations: [],
      blockedUsers: [],
      prizeDistributions: [],
      banAppeals: [],
      commentaryBookings: [],
    };

    await db.collection('prismamockdbs').updateOne(
      { key: 'arena_x_mock_db' },
      { $set: { key: 'arena_x_mock_db', data: prismaMockData, updatedAt: new Date() } },
      { upsert: true }
    );
    console.log('   ✓ PrismaMockDb synced with 4 users + wallets.');

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DATABASE SEEDED SUCCESSFULLY!');
    console.log('═'.repeat(60));
    console.log('\n📋 ACCOUNTS:');
    console.log('   OWNER  → arenaxgamingworld@gmail.com  (₹5,000)');
    console.log('   ADMIN  → varun.sehgal02@gmail.com     (₹0)');
    console.log('   PLAYER → testplayer1@arenax.gg         (₹0)');
    console.log('   PLAYER → testplayer2@arenax.gg         (₹0)');
    console.log('   Password: V@run2Sehgal05! (all accounts)');
    console.log('   All tournaments, clans, messages removed.\n');

    if (require.main === module) {
      process.exit(0);
    }
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    if (require.main === module) {
      process.exit(1);
    }
    throw err;
  }
};

if (require.main === module) {
  seedData();
}

module.exports = seedData;
