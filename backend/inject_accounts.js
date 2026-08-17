const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const MONGO_URI = 'mongodb://arenax_user:Mama2Sehgal05@ac-4zane8j-shard-00-00.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-01.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-02.zne7hfh.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-4zane8j-shard-0&authSource=admin&retryWrites=true&w=majority';

async function injectAccounts() {
  console.log('🚀 Connecting to Live MongoDB Atlas...');
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB!');

    const passwordHash = await bcrypt.hash('Password123!', 10);
    const usersToInsert = [];

    for (let i = 1; i <= 20; i++) {
      const username = `arena_bot_${Date.now()}_${i}`;
      usersToInsert.push({
        name: `Bot Omega ${i}`,
        username: username,
        email: `${username}@test.com`,
        password: passwordHash,
        phone: `88888${i.toString().padStart(5, '0')}`,
        role: 'user',
        isEmailVerified: true,
        isPhoneVerified: true,
        banned: false,
        stats: {
          wins: 0,
          losses: 0,
          draws: 0,
          totalMatches: 0,
          winRate: 0,
          tournamentWins: 0
        },
        wallet: {
          balance: 0,
          totalWinnings: 0,
          transactions: []
        }
      });
    }

    console.log('⚡ Injecting 20 fully verified accounts directly into the database...');
    await User.insertMany(usersToInsert);
    
    console.log('🎉 INJECTION COMPLETE! 20 Accounts successfully created!');
    console.log('You can now log in with any of these accounts using the password: Password123!');
    
    // Print a few sample accounts
    console.log('\n--- SAMPLE ACCOUNTS ---');
    for (let i = 0; i < 3; i++) {
      console.log(`Username: ${usersToInsert[i].username}`);
    }
    console.log('-----------------------\n');

  } catch (err) {
    console.error('❌ Injection Failed:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB.');
  }
}

injectAccounts();
