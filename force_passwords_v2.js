const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Direct seedlist bypass to avoid Jio DNS SRV drops
const uri = 'mongodb://arenax:ArenaX2026!@ac-17vynf6-shard-00-00.t7onakv.mongodb.net:27017,ac-17vynf6-shard-00-01.t7onakv.mongodb.net:27017,ac-17vynf6-shard-00-02.t7onakv.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-2y4j7m-shard-0&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';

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
        console.error('Failed to connect:', err);
        process.exit(1);
    });
