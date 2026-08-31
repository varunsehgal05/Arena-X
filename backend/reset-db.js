/**
 * ARENA X — Production Database Reset & Reseed Script
 * 
 * This script:
 * 1. Connects to MongoDB Atlas (production)
 * 2. Deletes ALL collections data
 * 3. Creates 10 accounts: 1 Owner (Admin), 3 Admins, 2 Sub Admins, 1 Test Account, 3 Users 
 * 4. Password for all: password123
 */

// Removed explicit DNS ipv4first to allow SRV lookup

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// MongoDB Atlas — direct connection (bypasses SRV DNS issues)
const MONGO_URI = 'mongodb://arenaxgamingworld_db_user:FyEvFDUYjcg2Zrjw@ac-qaryw2d-shard-00-00.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-01.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-02.t7onakv.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-l2j2ho-shard-0&authSource=admin&retryWrites=true&w=majority&appName=arenax';

async function resetAndSeed() {
  try {
    console.log('🔄 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 60000,
      connectTimeoutMS: 60000,
      socketTimeoutMS: 60000,
    });
    console.log('✅ Connected to MongoDB Atlas.');

    const db = mongoose.connection.db;

    // ── Step 1: Drop ALL collections ──
    console.log('\n🗑️  WIPING ALL COLLECTIONS...');
    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      try {
        await db.collection(col.name).deleteMany({});
        console.log(`   ✓ Cleared: ${col.name}`);
      } catch (err) {
        console.log(`   ⚠ Could not clear ${col.name}: ${err.message}`);
      }
    }
    console.log('✅ All collections emptied.\n');

    // ── Step 2: Hash the password ──
    const password = 'password123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ── Step 3: Create 10 user accounts ──
    const usersCollection = db.collection('users');

    const generateUser = (name, username, email, role, tag, wallet = 0) => ({
      _id: new mongoose.Types.ObjectId().toString(),
      name,
      username,
      tag,
      email,
      password: hashedPassword,
      role,
      level: role === 'owner' ? 99 : role === 'admin' ? 50 : role === 'sub_admin' ? 25 : 1,
      xp: role === 'owner' ? 50000 : 0,
      reputation: 100,
      walletBalance: wallet,
      region: 'IN',
      playstyle: 'Strategic',
      status: 'online',
      verified: true,
      banned: false,
      isEmailVerified: true,
      isPhoneVerified: true,
      twoFactorEnabled: false,
      loginAttempts: 0,
      isCreator: false,
      creatorStatus: 'none',
      pfpApprovalStatus: 'approved',
      avatar: '',
      stats: { wins: 0, losses: 0, tournaments: 0, earnings: 0 },
      conductRecord: { teamsLeft: 0, bansReceived: 0, reportsAgainst: 0, tournamentsForfeited: 0, warnings: 0 },
      achievements: [],
      games: [],
      followers: [],
      following: [],
      blockedUsers: [],
      acceptedChats: [],
      ignoredChats: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const definedUsers = [
      generateUser('Arena X Owner', 'arenax_owner', 'arenaxgamingworld@gmail.com', 'owner', '#OWN3RX', 5000),
      generateUser('Admin One', 'admin_1', 'admin1@arenax.gg', 'admin', '#ADM1NX', 0),
      generateUser('Admin Two', 'admin_2', 'admin2@arenax.gg', 'admin', '#ADM2NX', 0),
      generateUser('Admin Three', 'admin_3', 'admin3@arenax.gg', 'admin', '#ADM3NX', 0),
      generateUser('Sub Admin 1', 'sub_admin1', 'subadmin1@arenax.gg', 'sub_admin', '#SUB001', 0),
      generateUser('Sub Admin 2', 'sub_admin2', 'subadmin2@arenax.gg', 'sub_admin', '#SUB002', 0),
      generateUser('Test Account', 'test_act', 'test@arenax.gg', 'player', '#TST001', 0),
      generateUser('User Player 1', 'user_1', 'user1@arenax.gg', 'player', '#USR001', 0),
      generateUser('User Player 2', 'user_2', 'user2@arenax.gg', 'player', '#USR002', 0),
      generateUser('User Player 3', 'user_3', 'user3@arenax.gg', 'player', '#USR003', 0),
    ];

    console.log('🌱 Creating accounts...');
    await usersCollection.insertMany(definedUsers);

    definedUsers.forEach(u => {
      console.log(`   ✓ ${u.name.padEnd(15)}: ${u.email.padEnd(30)} (role: ${u.role}, wallet: ₹${u.walletBalance})`);
    });

    // ── Step 4: Also update the PrismaMockDb (used by frontend Prisma mock) ──
    console.log('\n🔄 Updating PrismaMockDb for frontend Prisma compatibility...');
    const prismaMockCollection = db.collection('prismamockdbs');

    const prismaMockData = {
      users: definedUsers.map(u => ({
        id: u._id,
        name: u.name,
        username: u.username,
        tag: u.tag,
        email: u.email,
        password: hashedPassword,
        role: u.role.toUpperCase(),
        registrationStatus: 'COMPLETE',
        avatar: '',
        region: 'IN',
        playstyle: 'Strategic',
        status: 'ONLINE',
        level: u.level,
        xp: u.xp,
        reputation: u.reputation,
        wins: 0, losses: 0, tournaments: 0, earnings: 0,
        teamsLeft: 0, bansReceived: 0, reportsAgainst: 0, tournamentsForfeited: 0, warnings: 0,
        isEmailVerified: true,
        isPhoneVerified: true,
        verified: true,
        twoFactorEnabled: false,
        loginAttempts: 0,
        banned: false,
        creatorStatus: 'NONE',
        isCreator: false,
        pfpApprovalStatus: 'approved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      wallets: definedUsers.map(u => ({
        id: 'wallet_' + u.role + '_' + u._id,
        userId: u._id,
        balance: u.walletBalance.toFixed(2),
        version: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      // Empty arrays for all other models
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

    await prismaMockCollection.updateOne(
      { key: 'arena_x_mock_db' },
      { $set: { key: 'arena_x_mock_db', data: prismaMockData, updatedAt: new Date() } },
      { upsert: true }
    );
    console.log('   ✓ PrismaMockDb updated with 10 users + wallets.');

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DATABASE RESET COMPLETE!');
    console.log('═'.repeat(60));
    console.log('\n🔑 Password for ALL accounts: password123');
    console.log('🏆 All tournaments, clans, messages, etc. have been removed.\n');

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB.\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Reset failed:', err);
    process.exit(1);
  }
}

resetAndSeed();
