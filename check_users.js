require('dotenv').config({ path: './backend/.env' });
const mongoose = require('mongoose');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    const User = require('./backend/models/User');
    const users = await User.find({ role: { $in: ['owner', 'admin', 'sub_admin', 'user'] } }, 'username role password').lean();
    console.log(JSON.stringify(users, null, 2));
    process.exit(0);
}
run();
