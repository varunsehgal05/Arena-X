require('dotenv').config({ path: './backend/.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    const User = require('./backend/models/User');

    const credentials = [
        { username: 'arenax_owner', password: '1ba30643a607' },
        { username: 'arenax_admin', password: '2f6b359c63dd' },
        { username: 'arenax_subadmin', password: '425eb95b6b24' },
        { username: 'arenax_test', password: '8413e5fc6bc3' },
    ];

    for (const cred of credentials) {
        const user = await User.findOne({ username: cred.username }).select('+password');
        if (!user) {
            console.log(`[USER NOT FOUND] ${cred.username}`);
            continue;
        }
        const isMatch = await bcrypt.compare(cred.password, user.password);
        console.log(`[AUTH] ${cred.username}: MATCH=${isMatch}`);
    }
    process.exit(0);
}
run();
