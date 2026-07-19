/**
 * ARENA X — Production Database Reset & Reseed Script
 * 
 * This script:
 * 1. Connects to MongoDB Atlas (production)
 * 2. Deletes ALL collections data
 * 3. Creates 4 accounts: Owner, Admin, TestPlayer1, TestPlayer2
 * 4. Sets owner wallet to ₹5000, all others to ₹0
 * 5. Removes all tournaments, clans, messages, etc.
 */

const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// MongoDB Atlas — direct connection (bypasses SRV DNS issues)
const MONGO_URI = 'mongodb://arenax_user:Mama2Sehgal05@ac-4zane8j-shard-00-00.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-01.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-02.zne7hfh.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-11f41a-shard-0&authSource=admin&retryWrites=true&w=majority';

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
    const password = 'V@run2Sehgal05!';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ── Step 3: Create 4 user accounts ──
    const usersCollection = db.collection('users');

    const ownerUser = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Arena X Owner',
      username: 'arenax_owner',
      tag: '#OWN3RX',
      email: 'arenaxgamingworld@gmail.com',
      password: hashedPassword,
      role: 'owner',
      level: 99,
      xp: 50000,
      reputation: 100,
      walletBalance: 5000,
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
    };

    const adminUser = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Varun Sehgal',
      username: 'varun_admin',
      tag: '#ADM1NX',
      email: 'varun.sehgal02@gmail.com',
      password: hashedPassword,
      role: 'admin',
      level: 50,
      xp: 10000,
      reputation: 95,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Aggressive',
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
    };

    const testPlayer1 = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Test Player One',
      username: 'test_player1',
      tag: '#TST001',
      email: 'testplayer1@arenax.gg',
      password: hashedPassword,
      role: 'player',
      level: 1,
      xp: 0,
      reputation: 50,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Casual',
      status: 'online',
      verified: false,
      banned: false,
      isEmailVerified: true,
      isPhoneVerified: false,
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
    };

    const testPlayer2 = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Test Player Two',
      username: 'test_player2',
      tag: '#TST002',
      email: 'testplayer2@arenax.gg',
      password: hashedPassword,
      role: 'player',
      level: 1,
      xp: 0,
      reputation: 50,
      walletBalance: 0,
      region: 'IN',
      playstyle: 'Competitive',
      status: 'online',
      verified: false,
      banned: false,
      isEmailVerified: true,
      isPhoneVerified: false,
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
    };

    console.log('🌱 Creating accounts...');
    await usersCollection.insertMany([ownerUser, adminUser, testPlayer1, testPlayer2]);
    console.log('   ✓ Owner:       arenaxgamingworld@gmail.com  (role: owner,  wallet: ₹5000)');
    console.log('   ✓ Admin:       varun.sehgal02@gmail.com     (role: admin,  wallet: ₹0)');
    console.log('   ✓ Test Player: testplayer1@arenax.gg        (role: player, wallet: ₹0)');
    console.log('   ✓ Test Player: testplayer2@arenax.gg        (role: player, wallet: ₹0)');

    // ── Step 4: Also update the PrismaMockDb (used by frontend Prisma mock) ──
    console.log('\n🔄 Updating PrismaMockDb for frontend Prisma compatibility...');
    const prismaMockCollection = db.collection('prismamockdbs');
    
    const prismaMockData = {
      users: [
        {
          id: ownerUser._id,
          name: ownerUser.name,
          username: ownerUser.username,
          tag: ownerUser.tag,
          email: ownerUser.email,
          password: hashedPassword,
          role: 'OWNER',
          registrationStatus: 'COMPLETE',
          avatar: '',
          region: 'IN',
          playstyle: 'Strategic',
          status: 'ONLINE',
          level: 99,
          xp: 50000,
          reputation: 100,
          wins: 0,
          losses: 0,
          tournaments: 0,
          earnings: 0,
          teamsLeft: 0,
          bansReceived: 0,
          reportsAgainst: 0,
          tournamentsForfeited: 0,
          warnings: 0,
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
        },
        {
          id: adminUser._id,
          name: adminUser.name,
          username: adminUser.username,
          tag: adminUser.tag,
          email: adminUser.email,
          password: hashedPassword,
          role: 'ADMIN',
          registrationStatus: 'COMPLETE',
          avatar: '',
          region: 'IN',
          playstyle: 'Aggressive',
          status: 'ONLINE',
          level: 50,
          xp: 10000,
          reputation: 95,
          wins: 0,
          losses: 0,
          tournaments: 0,
          earnings: 0,
          teamsLeft: 0,
          bansReceived: 0,
          reportsAgainst: 0,
          tournamentsForfeited: 0,
          warnings: 0,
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
        },
        {
          id: testPlayer1._id,
          name: testPlayer1.name,
          username: testPlayer1.username,
          tag: testPlayer1.tag,
          email: testPlayer1.email,
          password: hashedPassword,
          role: 'PLAYER',
          registrationStatus: 'COMPLETE',
          avatar: '',
          region: 'IN',
          playstyle: 'Casual',
          status: 'ONLINE',
          level: 1,
          xp: 0,
          reputation: 50,
          wins: 0,
          losses: 0,
          tournaments: 0,
          earnings: 0,
          teamsLeft: 0,
          bansReceived: 0,
          reportsAgainst: 0,
          tournamentsForfeited: 0,
          warnings: 0,
          isEmailVerified: true,
          isPhoneVerified: false,
          verified: false,
          twoFactorEnabled: false,
          loginAttempts: 0,
          banned: false,
          creatorStatus: 'NONE',
          isCreator: false,
          pfpApprovalStatus: 'approved',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: testPlayer2._id,
          name: testPlayer2.name,
          username: testPlayer2.username,
          tag: testPlayer2.tag,
          email: testPlayer2.email,
          password: hashedPassword,
          role: 'PLAYER',
          registrationStatus: 'COMPLETE',
          avatar: '',
          region: 'IN',
          playstyle: 'Competitive',
          status: 'ONLINE',
          level: 1,
          xp: 0,
          reputation: 50,
          wins: 0,
          losses: 0,
          tournaments: 0,
          earnings: 0,
          teamsLeft: 0,
          bansReceived: 0,
          reportsAgainst: 0,
          tournamentsForfeited: 0,
          warnings: 0,
          isEmailVerified: true,
          isPhoneVerified: false,
          verified: false,
          twoFactorEnabled: false,
          loginAttempts: 0,
          banned: false,
          creatorStatus: 'NONE',
          isCreator: false,
          pfpApprovalStatus: 'approved',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      wallets: [
        {
          id: 'wallet_owner_' + ownerUser._id,
          userId: ownerUser._id,
          balance: '5000.00',
          version: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'wallet_admin_' + adminUser._id,
          userId: adminUser._id,
          balance: '0.00',
          version: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'wallet_test1_' + testPlayer1._id,
          userId: testPlayer1._id,
          balance: '0.00',
          version: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'wallet_test2_' + testPlayer2._id,
          userId: testPlayer2._id,
          balance: '0.00',
          version: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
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
    console.log('   ✓ PrismaMockDb updated with 4 users + wallets.');

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DATABASE RESET COMPLETE!');
    console.log('═'.repeat(60));
    console.log('\n📋 ACCOUNT SUMMARY:');
    console.log('┌─────────────────────────────────────────────────────────┐');
    console.log('│ Role   │ Email                          │ Wallet       │');
    console.log('├────────┼────────────────────────────────┼──────────────┤');
    console.log('│ OWNER  │ arenaxgamingworld@gmail.com     │ ₹5,000       │');
    console.log('│ ADMIN  │ varun.sehgal02@gmail.com        │ ₹0           │');
    console.log('│ PLAYER │ testplayer1@arenax.gg           │ ₹0           │');
    console.log('│ PLAYER │ testplayer2@arenax.gg           │ ₹0           │');
    console.log('└─────────────────────────────────────────────────────────┘');
    console.log('\n🔑 Password for ALL accounts: V@run2Sehgal05!');
    console.log('🏆 All tournaments, clans, messages, etc. have been removed.');
    console.log('');

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB.\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Reset failed:', err);
    process.exit(1);
  }
}

resetAndSeed();
