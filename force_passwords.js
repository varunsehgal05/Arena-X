require('dotenv').config({ path: './backend/.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const uri = process.env.MONGO_URI;

mongoose.connect(uri)
    .then(async () => {
        console.log('Connected to Live DB for Password Force');
        const db = mongoose.connection.db;

        // Hash new universal password
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash('ArenaXLaunch2026!', salt);

        // Update all specific test accounts
        const usernames = ['arenax_owner', 'arenax_admin', 'arenax_subadmin', 'arenax_test'];
        const result = await db.collection('users').updateMany(
            { username: { $in: usernames } },
            { $set: { password: hash } }
        );

        console.log(`Updated passwords for ${result.modifiedCount} accounts.`);

        // Print the emails for these accounts
        const accounts = await db.collection('users').find({ username: { $in: usernames } }).toArray();
        accounts.forEach(a => {
            console.log(`Account: ${a.username} | Email: ${a.email} | Role: ${a.role}`);
        });

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
