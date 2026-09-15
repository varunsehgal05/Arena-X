require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const dns = require('dns');
const fs = require('fs');
const User = require('./models/User');

dns.setServers(['8.8.8.8', '8.8.4.4']);

async function run() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const usernames = ['arenax_owner', 'arenax_admin', 'arenax_subadmin', 'arenax_test'];
        const credentials = {};

        for (const username of usernames) {
            const password = crypto.randomBytes(6).toString('hex');
            const salt = await bcrypt.genSalt(10);
            const hash = await bcrypt.hash(password, salt);
            await User.updateOne({ username }, { $set: { password: hash } });
            credentials[username] = password;
        }

        fs.writeFileSync('creds_output.txt', JSON.stringify(credentials, null, 2));
        console.log("CREDENTIALS_GENERATED!");
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
run();
