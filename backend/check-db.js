const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function runCheck() {
    try {
        console.log('🔄 Connecting to MongoDB to verify accounts...');

        // We will use the direct host connection string established earlier
        const MONGO_URI = 'mongodb://arenaxgamingworld_db_user:FyEvFDUYjcg2Zrjw@ac-qaryw2d-shard-00-00.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-01.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-02.t7onakv.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-l2j2ho-shard-0&authSource=admin&retryWrites=true&w=majority&appName=arenax';

        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected.');

        const count = await User.countDocuments();
        console.log(`\n📊 Total Users Found in Database: ${count}`);

        const users = await User.find({}, 'name email role walletBalance').lean();
        console.table(users.map(u => ({
            Name: u.name,
            Email: u.email,
            Role: u.role,
            Wallet: `₹${u.walletBalance}`
        })));

        const mockCount = await mongoose.connection.db.collection('prismamockdbs').countDocuments();
        console.log(`\n📊 Prisma Mock Records Found: ${mockCount > 0 ? 'Yes' : 'No'}`);

    } catch (e) {
        console.error('❌ Check failed:', e);
    } finally {
        process.exit(0);
    }
}
runCheck();
