const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/.env' });

const User = require('./models/User');
const Clan = require('./models/Clan');
const Tournament = require('./models/Tournament');

async function seed() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        console.log('Creating mock user for seeding...');
        let owner = await User.findOne({ email: 'admin@arenax.gg' });
        if (!owner) {
            owner = await User.create({
                username: 'AdminHost',
                name: 'Admin Host',
                email: 'admin@arenax.gg',
                password: 'Password123!',
                role: 'admin',
                isVerified: true
            });
        }

        console.log('Seeding Clans...');
        await Clan.deleteMany({ name: { $regex: /^Team Elite/ } });
        const clanNames = ['Team Elite Alpha', 'Team Elite Bravo', 'Team Elite Charlie', 'Team Elite Delta', 'Team Elite Echo'];
        for (let i = 0; i < clanNames.length; i++) {
            await Clan.create({
                name: clanNames[i],
                tag: `TEA${i}`,
                owner: owner._id,
                members: [{ user: owner._id, role: 'leader' }],
                rankPoints: 1000 + (i * 150)
            });
        }

        console.log('Seeding Tournaments...');
        await Tournament.deleteMany({ title: { $regex: /^Open Qualifier/ } });
        const statuses = ['upcoming', 'open', 'live', 'completed', 'open'];
        for (let i = 0; i < 5; i++) {
            await Tournament.create({
                title: `Open Qualifier Series #${i + 100}`,
                game: 'CODM',
                mode: '5v5 MP',
                region: 'IN',
                entryFee: i * 50,
                prizePool: i * 5000 + 1000,
                maxTeams: 16,
                status: statuses[i],
                startsAt: new Date(Date.now() + (i * 86400000)),
                host: owner._id,
                paymentStatus: 'verified' // Skips escrow wall
            });
        }

        console.log('Seed light completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
}

seed();
