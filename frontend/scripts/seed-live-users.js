const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env' });

const MONGO_URI = process.env.MONGO_URI;

async function seedLiveDatabase() {
  if (!MONGO_URI) {
    console.error("❌ MONGO_URI not found in .env");
    process.exit(1);
  }

  console.log("🔌 Connecting to Live MongoDB Cluster...");
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    const db = client.db('arenax'); 
    // Usually the database name is provided in the connection string or defaults to test.
    // In Prisma, it maps to the DB name in the URL.
    
    console.log("✅ Connected. Dropping previous test users...");
    const usersCollection = db.collection('User');
    const walletsCollection = db.collection('Wallet');

    // Delete any user whose email starts with livetester or username starts with livetest
    const deleteQuery = {
      $or: [
        { email: { $regex: /^livetester/i } },
        { username: { $regex: /^livetest/i } }
      ]
    };

    const deleteResult = await usersCollection.deleteMany(deleteQuery);
    console.log(`🗑️ Deleted ${deleteResult.deletedCount} old test users.`);

    console.log("🌱 Seeding 10 new test users...");
    const hashedPassword = await bcrypt.hash("TestPassword123!", 12);
    
    const newUsers = [];
    for (let i = 1; i <= 10; i++) {
      const email = `livetester${Date.now()}${i}@gmail.com`;
      const username = `livetest${Date.now().toString().slice(-4)}${i}`;
      const userId = new ObjectId();

      newUsers.push({
        _id: userId,
        name: `Live Tester ${i}`,
        username: username,
        email: email,
        password: hashedPassword,
        tag: `TEST${i}`,
        role: "player",
        isEmailVerified: true, // Bypass OTP requirement!
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    const insertResult = await usersCollection.insertMany(newUsers);
    console.log(`✅ Seeded ${insertResult.insertedCount} users successfully.`);

    console.log("💰 Creating wallets for test users...");
    const newWallets = newUsers.map(u => ({
      _id: new ObjectId(),
      userId: u._id,
      balance: 1000,
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    await walletsCollection.insertMany(newWallets);
    console.log(`✅ Seeded 10 wallets.`);

    const fs = require('fs');
    const path = require('path');
    const credentials = newUsers.map(u => ({ email: u.email, username: u.username, password: "TestPassword123!" }));
    fs.writeFileSync(path.join(__dirname, 'seeded-users.json'), JSON.stringify(credentials, null, 2));
    console.log("📄 Exported credentials to seeded-users.json");

    console.log("\n🎉 Seed process completed successfully. The Live E2E script can now log in!");
  } catch (error) {
    console.error("💥 Error during seeding:", error);
  } finally {
    await client.close();
  }
}

seedLiveDatabase();
