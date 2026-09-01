require('dotenv').config();
const path = require('path');
const mongoose = require('mongoose');
const User = require('./models/User');
const Clan = require('./models/Clan');
const Tournament = require('./models/Tournament');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
const { Scrim, Report, Leaderboard, Message, RecruitmentPost } = require('./models/index');

const seedData = async (options = {}) => {
  try {
    // Only connect if not already connected
    if (mongoose.connection.readyState !== 1) {
      const mongoUri = process.env.MONGO_URI;
      if (!mongoUri || mongoUri.includes('<db_username>')) {
        console.error('❌ Error: Please configure a valid MONGO_URI in your .env file before running seeders.');
        if (require.main === module) process.exit(1);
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
        if (require.main === module) process.exit(0);
        return;
      }
    }

    // ── Clear ALL existing data in MongoDB Atlas ──
    console.log('🗑️ Cleaning ALL collections...');
    const db = mongoose.connection.db;
    if (db && typeof db.collections === 'function') {
      const collections = await db.collections();
      for (const col of collections) {
        try {
          await col.deleteMany({});
          console.log(`   ✓ Cleared: ${col.collectionName}`);
        } catch (err) {
          console.log(`   ⚠ Could not clear ${col.collectionName}: ${err.message}`);
        }
      }
    } else {
      const models = [User, Clan, Tournament, Scrim, Report, Leaderboard, Message, RecruitmentPost];
      for (const m of models) {
        try { await m.deleteMany({}); } catch (e) { }
      }
    }

    // ── Create 10 accounts ──
    console.log('🌱 Seeding Users (10 accounts)...');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('password123', 10);

    const generateUserData = (name, username, email, role, tag, wallet = 0) => ({
      name, username, tag, email, password: hashedPassword,
      role,
      level: role === 'owner' ? 99 : role === 'admin' ? 50 : role === 'sub_admin' ? 25 : 1,
      xp: role === 'owner' ? 50000 : 0,
      reputation: 100, walletBalance: wallet, region: 'IN', playstyle: 'Strategic',
      verified: true, isEmailVerified: true, isPhoneVerified: true,
    });

    const definitions = [
      generateUserData('Arena X Owner', 'arenax_owner', 'arenaxgamingworld@gmail.com', 'owner', '#OWN3RX', 5000),
      generateUserData('Admin One', 'admin_1', 'admin1@arenax.gg', 'admin', '#ADM1NX', 0),
      generateUserData('Admin Two', 'admin_2', 'admin2@arenax.gg', 'admin', '#ADM2NX', 0),
      generateUserData('Admin Three', 'admin_3', 'admin3@arenax.gg', 'admin', '#ADM3NX', 0),
      generateUserData('Sub Admin 1', 'sub_admin1', 'subadmin1@arenax.gg', 'sub_admin', '#SUB001', 0),
      generateUserData('Sub Admin 2', 'sub_admin2', 'subadmin2@arenax.gg', 'sub_admin', '#SUB002', 0),
      generateUserData('Test Account', 'test_act', 'test@arenax.gg', 'player', '#TST001', 0),
      generateUserData('User Player 1', 'user_1', 'user1@arenax.gg', 'player', '#USR001', 0),
      generateUserData('User Player 2', 'user_2', 'user2@arenax.gg', 'player', '#USR002', 0),
      generateUserData('User Player 3', 'user_3', 'user3@arenax.gg', 'player', '#USR003', 0),
    ];

    const users = await User.insertMany(definitions);

    users.forEach(u => {
      console.log(`   ✓ ${u.name.padEnd(15)}: ${u.email.padEnd(30)} (role: ${u.role}, wallet: ₹${u.walletBalance})`);
    });

    // ── Update PrismaMockDb for frontend Prisma compatibility ──
    console.log('\n🔄 Syncing PrismaMockDb for frontend...');
    const prismaMockData = {
      users: users.map(u => ({
        id: u._id.toString(), name: u.name, username: u.username, tag: u.tag, email: u.email,
        password: u.password, role: u.role.toUpperCase(), registrationStatus: 'COMPLETE',
        avatar: u.avatar || '', region: u.region, playstyle: u.playstyle || '', status: 'ONLINE',
        level: u.level, xp: u.xp, reputation: u.reputation, wins: 0, losses: 0, tournaments: 0, earnings: 0,
        teamsLeft: 0, bansReceived: 0, reportsAgainst: 0, tournamentsForfeited: 0, warnings: 0,
        isEmailVerified: true, isPhoneVerified: true, verified: true, twoFactorEnabled: false,
        loginAttempts: 0, banned: false, creatorStatus: 'NONE', isCreator: false, pfpApprovalStatus: 'approved',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      })),
      wallets: users.map(u => ({
        id: 'wallet_' + u._id.toString(), userId: u._id.toString(), balance: u.walletBalance.toFixed(2),
        version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      })),
      tournaments: [], tournamentTeams: [], matchs: [], transactions: [], deposits: [], withdrawals: [],
      otps: [], refreshTokens: [], devices: [], notifications: [], gameProfiles: [], achievements: [],
      messages: [], chats: [], clans: [], clanMembers: [], communitys: [], communityMembers: [], posts: [],
      likes: [], comments: [], clips: [], clipReactions: [], clipReports: [], scrims: [], reports: [],
      leaderboards: [], recruitmentPosts: [], auditLogs: [], chatViolations: [], blockedUsers: [],
      prizeDistributions: [], banAppeals: [], commentaryBookings: [],
    };

    const dbObj = mongoose.connection.db;
    if (dbObj && typeof dbObj.collection === 'function') {
      await dbObj.collection('prismamockdbs').updateOne(
        { key: 'arena_x_mock_db' },
        { $set: { key: 'arena_x_mock_db', data: prismaMockData, updatedAt: new Date() } },
        { upsert: true }
      );
      console.log('   ✓ PrismaMockDb synced with 10 users + wallets.');
    }

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DATABASE SEEDED SUCCESSFULLY!');
    console.log('═'.repeat(60));
    console.log('   Password: password123 (all accounts)');
    console.log('   All previous tournaments, clans, messages removed.\n');

    if (require.main === module) process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    if (require.main === module) process.exit(1);
    throw err;
  }
};

if (require.main === module) seedData();
module.exports = seedData;
