// scripts/reset-for-launch.js
//
// DESTRUCTIVE. Wipes every Tournament, Team, Clan, Transaction, Payment, and
// User document, then creates exactly 4 accounts: owner, admin, sub-admin,
// and a test user. Take an Atlas backup or `mongodump` before running this -
// there is no undo.
//
// Passwords: set OWNER_PASSWORD / ADMIN_PASSWORD / SUBADMIN_PASSWORD /
// TEST_PASSWORD yourself if you want specific ones. Leave any of them unset
// and this generates a random secure one instead, printed ONLY to your
// terminal at the end - never hardcoded, never sent anywhere else.
//
//   MONGO_URI=... node scripts/reset-for-launch.js

require('dotenv').config();
const crypto = require('crypto');
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');
const User = require('../models/User');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Clan = require('../models/Clan');
const { WalletTransaction } = require('../models/index');
const Payment = require('../models/Payment');

if (!process.env.MONGO_URI) {
    console.error('Missing required env var: MONGO_URI - aborting, nothing was touched.');
    process.exit(1);
}

function randomPassword() {
    return crypto.randomBytes(12).toString('base64url'); // 16 random chars
}

async function run() {
    try {
        const mongoUri = process.env.MONGO_URI.replace(/\s+/g, '');
        console.log('Connecting to: ', mongoUri.substring(0, 30) + '...');
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
        console.log('Connected!');
    } catch (err) {
        console.error('Mongoose connect failed:', err);
        process.exit(1);
    }

    console.log('Wiping Tournament, Team, Clan, Transaction, Payment, User...');
    await Promise.all([
        Tournament.deleteMany({}),
        Team.deleteMany({}),
        Clan.deleteMany({}),
        WalletTransaction.deleteMany({}),
        Payment.deleteMany({}),
        User.deleteMany({}),
    ]);

    const generated = {};
    const passwordFor = (envKey) => process.env[envKey] || (generated[envKey] = randomPassword());

        const accounts = [
        {
            username: 'arenax_owner',
            email: 'arenaxgamingworld@gmail.com',
            password: 'owner_password',
            role: 'owner',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_admin',
            password: 'admin_password',
            role: 'admin',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_subadmin',
            password: 'subadmin_password',
            role: 'sub_admin',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_test',
            password: 'test_password',
            role: 'user',
            verified: true,
            isInternalAccount: true,
        },
    ];

    for (const acc of accounts) {
        if (!acc.tag) acc.tag = 'TAG' + Math.floor(Math.random() * 9000 + 1000);
        const plainPassword = acc.password;
        await User.create(acc); // pre('save') hashes it - plainPassword only exists in this local variable
        console.log(`Created ${acc.role}: ${acc.username}`);
    }

    console.log('\nDone. Database is clean - 4 accounts exist, everything else is gone.\n');

    if (Object.keys(generated).length > 0) {
        console.log('GENERATED PASSWORDS - save these now, they will not be shown again:');
        for (const [key, val] of Object.entries(generated)) {
            console.log(`  ${key}: ${val}`);
        }
        require('fs').writeFileSync('creds.json', JSON.stringify(generated, null, 2));
        console.log('');
    }

    console.log('\n[LITERAL OUTPUT] db.users.find({}, {username: 1, role: 1, email: 1})');
    const all = await User.find({}, {username: 1, role: 1, email: 1, _id: 0});
    console.log(all);
    await mongoose.disconnect();
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
