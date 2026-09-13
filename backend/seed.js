require('dotenv').config();
const path = require('path');
const mongoose = require('mongoose');
const crypto = require('crypto');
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

    // ── Generate secure random passwords ──
    const generatePassword = () => crypto.randomBytes(16).toString('base64url');

    const ownerPass = generatePassword();
    const adminPass = generatePassword();
    const subadminPass = generatePassword();
    const testPass = generatePassword();

    // ── Create 4 required internal accounts ──
    console.log('🌱 Seeding Internal Accounts (4 accounts)...');

    const internalAccounts = [
      {
        name: 'Arena X Owner', username: 'arenax_owner', email: 'arenaxgamingworld@gmail.com',
        password: ownerPass, role: 'owner', tag: '#OWN3RX',
        isInternalAccount: true, verified: true,
      },
      {
        name: 'Arena X Admin', username: 'arenax_admin', email: 'admin@arenax.gg',
        password: adminPass, role: 'admin', tag: '#ADM1NX',
        isInternalAccount: true, verified: true,
      },
      {
        name: 'Arena X Sub-Admin', username: 'arenax_subadmin', email: 'subadmin@arenax.gg',
        password: subadminPass, role: 'sub-admin', tag: '#SUB01X',
        isInternalAccount: true, verified: true,
      },
      {
        name: 'Arena X Test User', username: 'arenax_test', email: 'test@arenax.gg',
        password: testPass, role: 'user', tag: '#TST01X',
        isInternalAccount: true, verified: true,
      },
    ];

    // Use create() one-by-one so pre-save password hashing runs
    const createdUsers = [];
    for (const acct of internalAccounts) {
      const user = await User.create(acct);
      createdUsers.push(user);
      console.log(`   ✓ ${user.username.padEnd(20)} role: ${user.role.padEnd(10)} email: ${user.email}`);
    }

    // ── Print credentials to stdout for the operator ──
    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DATABASE SEEDED SUCCESSFULLY!');
    console.log('═'.repeat(60));
    console.log('\n🔑 INTERNAL ACCOUNT CREDENTIALS:');
    console.log('─'.repeat(60));
    console.log(`${'USERNAME'.padEnd(22)} ${'ROLE'.padEnd(12)} PASSWORD`);
    console.log('─'.repeat(60));
    console.log(`${'arenax_owner'.padEnd(22)} ${'owner'.padEnd(12)} ${ownerPass}`);
    console.log(`${'arenax_admin'.padEnd(22)} ${'admin'.padEnd(12)} ${adminPass}`);
    console.log(`${'arenax_subadmin'.padEnd(22)} ${'sub-admin'.padEnd(12)} ${subadminPass}`);
    console.log(`${'arenax_test'.padEnd(22)} ${'user'.padEnd(12)} ${testPass}`);
    console.log('─'.repeat(60));
    console.log('⚠️  Save these credentials securely. They cannot be recovered.\n');

    if (require.main === module) process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    if (require.main === module) process.exit(1);
    throw err;
  }
};

if (require.main === module) seedData();
module.exports = seedData;
