require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

async function seedContent() {
    try {
        console.log('🔄 Connecting to MongoDB to seed DEMO Tournaments & Clans...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected.');

        const User = require('../models/User');
        const Clan = require('../models/Clan');
        const Tournament = require('../models/Tournament');

        const adminUser = await User.findOne({ role: { $in: ['admin', 'owner'] } });
        if (!adminUser) {
            console.error('❌ Could not find an admin user to assign as the creator.');
            process.exit(1);
        }

        const testUsers = await User.find({ role: 'player' }).limit(3);

        console.log('🗑️ Clearing existing demo Tournaments and Clans...');
        await Tournament.deleteMany({});
        await Clan.deleteMany({});

        console.log('🌱 Seeding Clans...');
        const clans = await Clan.insertMany([
            {
                name: 'Team Liquid',
                tag: 'TL',
                leader: adminUser._id,
                members: [adminUser._id, ...(testUsers.map(u => u._id))],
                description: 'Elite international esports syndicate.',
                logo: '',
                region: 'Global',
                stats: { wins: 45, losses: 5, tournamentsWon: 12, totalEarnings: 154000 }
            },
            {
                name: 'Cloud9',
                tag: 'C9',
                leader: testUsers[0]?._id || adminUser._id,
                members: testUsers.map(u => u._id),
                description: 'Sky high aggressive gameplay.',
                logo: '',
                region: 'NA',
                stats: { wins: 38, losses: 12, tournamentsWon: 8, totalEarnings: 82000 }
            },
            {
                name: 'FaZe Clan',
                tag: 'FAZE',
                leader: testUsers[1]?._id || adminUser._id,
                members: testUsers.map(u => u._id),
                description: 'Snipers and frag movies.',
                logo: '',
                region: 'EU',
                stats: { wins: 50, losses: 20, tournamentsWon: 15, totalEarnings: 300000 }
            }
        ]);
        console.log('✅ Clans seeded.');

        console.log('🌱 Seeding Tournaments...');
        const now = new Date();
        const futureDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

        await Tournament.insertMany([
            {
                title: 'APEX LEGENDS GLOBAL SERIES: WINTER SPLIT',
                game: 'Apex Legends',
                description: 'The ultimate survival competition.',
                host: adminUser._id,
                status: 'open',
                startsAt: futureDate,
                prizePool: 500000,
                entryFee: 0,
                maxTeams: 64,
                teams: [{ team: clans[0]._id, players: clans[0].members }],
                mode: 'Squads',
                region: 'Global',
                featured: true
            },
            {
                title: 'VALORANT CHALLENGERS 2026',
                game: 'Valorant',
                description: 'Defuse or defend.',
                host: adminUser._id,
                status: 'live',
                startsAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Started 2 hours ago
                prizePool: 250000,
                entryFee: 500,
                maxTeams: 32,
                teams: [{ team: clans[1]._id, players: clans[1].members }, { team: clans[2]._id, players: clans[2].members }],
                mode: '5v5',
                region: 'Asia',
                featured: true
            },
            {
                title: 'BGMI PRO SCRIMS',
                game: 'BGMI',
                description: 'Daily highly competitive T1 scrims for professional syndicates.',
                host: adminUser._id,
                status: 'open',
                startsAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
                prizePool: 50000,
                entryFee: 100,
                maxTeams: 100,
                teams: [],
                mode: 'Squads',
                region: 'IN',
                featured: false
            }
        ]);
        console.log('✅ Tournaments seeded.');

        console.log('🎉 Demo Content generation complete!');
        process.exit(0);
    } catch (err) {
        console.error('Error seeding content:', err);
        process.exit(1);
    }
}

seedContent();
