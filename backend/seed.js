require('dotenv').config();
const path = require('path');

if (process.env.MOCK_DB === 'true') {
  const Module = require('module');
  const originalRequire = Module.prototype.require;
  Module.prototype.require = function(id) {
    if (id === 'mongoose') {
      const parentFile = this.filename || '';
      if (!parentFile.includes('mongoose-mock.js')) {
        return originalRequire.call(this, path.join(__dirname, 'mongoose-mock'));
      }
    }
    return originalRequire.apply(this, arguments);
  };
}

const mongoose = require('mongoose');
const User = require('./models/User');
const Clan = require('./models/Clan');
const Tournament = require('./models/Tournament');
const { Scrim, Report, Leaderboard, Message } = require('./models/index');

const seedData = async (options = {}) => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri || mongoUri.includes('<db_username>')) {
      console.error('❌ Error: Please configure a valid MONGO_URI in your .env file before running seeders.');
      if (require.main === module) {
        process.exit(1);
      }
      throw new Error('Invalid MONGO_URI');
    }

    console.log('🔄 Connecting to MongoDB to seed database...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected.');

    const force = options.force || process.argv.includes('--force');
    if (!force) {
      const userCount = await User.countDocuments({});
      if (userCount > 0) {
        console.log(`🌱 Database already has ${userCount} users. Skipping seeder. Use --force to override.`);
        if (require.main === module) {
          process.exit(0);
        }
        return;
      }
    }

    // Clear existing data
    console.log('🗑️ Cleaning collections...');
    await User.deleteMany({});
    await Clan.deleteMany({});
    await Tournament.deleteMany({});
    await Scrim.deleteMany({});
    await Report.deleteMany({});
    await Leaderboard.deleteMany({});

    console.log('🌱 Seeding Users...');
    const u1Id = '60b7e0000000000000000001';
    const u2Id = '60b7e0000000000000000002';
    const u3Id = '60b7e0000000000000000003';
    const shadowOpsId = new mongoose.Types.ObjectId('60b7e0000000000000000011');
    const neonWolvesId = new mongoose.Types.ObjectId('60b7e0000000000000000012');

    // Use .create() individually so the pre-save hook hashes passwords
    const u1 = await User.create({
      _id: u1Id,
      name: 'Varun',
      username: 'VarunX',
      tag: '#A52F8D',
      email: 'varun@arenax.gg',
      password: 'password123',
      role: 'admin',
      level: 42,
      xp: 8750,
      xpNext: 10000,
      rank: 'Diamond',
      rankIcon: '💎',
      region: 'IN-South',
      playstyle: 'Aggressive',
      kd: 3.2,
      walletBalance: 2450,
      reputation: 92,
      acceptedChats: [u2Id],
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    const u2 = await User.create({
      _id: u2Id,
      name: 'ZeroX',
      username: 'ZeroX',
      tag: '#B73K2P',
      email: 'zero@arenax.gg',
      password: 'password123',
      role: 'player',
      level: 55,
      xp: 12000,
      xpNext: 15000,
      rank: 'Legendary',
      rankIcon: '👑',
      region: 'IN-North',
      playstyle: 'Tactical',
      kd: 4.8,
      walletBalance: 5800,
      reputation: 98,
      acceptedChats: [u1Id],
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    const u3 = await User.create({
      _id: u3Id,
      name: 'toxic_CODM',
      username: 'toxic_codm',
      tag: '#T10G2Y',
      email: 'toxic@arenax.gg',
      password: 'password123',
      role: 'player',
      level: 12,
      xp: 500,
      xpNext: 1000,
      rank: 'Gold',
      rankIcon: '🎖️',
      region: 'IN-West',
      playstyle: 'Aggressive',
      kd: 1.1,
      walletBalance: 0,
      reputation: 45,
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    const users = [u1, u2, u3];


    const adminUser = users[0];
    const playerUser = users[1];

    console.log('🌱 Seeding Clans...');
    const clans = await Clan.insertMany([
      {
        _id: shadowOpsId,
        name: 'SHADOW OPS',
        tag: '[SHD]',
        logo: 'https://ui-avatars.com/api/?name=SHD&background=bc13fe&color=fff',
        description: 'Elite squad. Only top players. Win-first mentality.',
        leader: adminUser._id,
        members: [adminUser._id],
        maxMembers: 25,
        stats: {
          wins: 142,
          losses: 38,
          points: 1420
        },
        region: 'IN',
        status: 'approved',
        recruiting: true,
      },
      {
        _id: neonWolvesId,
        name: 'NEON WOLVES',
        tag: '[NWF]',
        logo: 'https://ui-avatars.com/api/?name=NWF&background=00eefc&color=000',
        description: 'Season 6 Champions. The wolves are always hunting.',
        leader: playerUser._id,
        members: [playerUser._id],
        maxMembers: 25,
        stats: {
          wins: 198,
          losses: 51,
          points: 1980
        },
        region: 'IN',
        status: 'pending',
        recruiting: true,
      }
    ]);

    // Link seeded users to their clans
    await User.findByIdAndUpdate(adminUser._id, { clan: clans[0]._id });
    await User.findByIdAndUpdate(playerUser._id, { clan: clans[1]._id });

    console.log('🌱 Seeding Tournaments...');
    await Tournament.insertMany([
      {
        title: 'CODM Squad Cup — Season 7',
        game: 'CODM',
        mode: '5v5 MP',
        entryFee: 200,
        prizePool: 4000,
        maxTeams: 32,
        teams: Array(24).fill({ paid: true, players: [] }),
        status: 'open',
        startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
        host: adminUser._id,
        map: 'Nuketown',
        rules: 'Standard 5v5 Hardpoint. No hacks. Screenshot proof required.',
        featured: true,
        region: 'IN',
        tags: ['squad', '5v5', 'mp'],
      },
      {
        title: 'Solo Sniper Championship',
        game: 'CODM',
        mode: 'BR Solo',
        entryFee: 100,
        prizePool: 2000,
        maxTeams: 64,
        teams: Array(51).fill({ paid: true, players: [] }),
        status: 'open',
        startsAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        host: adminUser._id,
        map: 'Isolated',
        rules: 'BR Solo. Top 10 advance. KD tiebreaker.',
        featured: false,
        region: 'IN',
        tags: ['solo', 'br', 'sniper'],
      },
      {
        title: '1v1 Gunfight Masters',
        game: 'CODM',
        mode: '1v1 MP',
        entryFee: 50,
        prizePool: 800,
        maxTeams: 32,
        teams: Array(32).fill({ paid: true, players: [] }),
        status: 'live',
        startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        host: playerUser._id,
        map: 'Saloon',
        rules: 'Best of 3. No shotguns.',
        featured: false,
        region: 'IN',
        tags: ['1v1', 'gunfight'],
      },
      {
        title: 'Duo BR Grind League',
        game: 'CODM',
        mode: 'BR Duo',
        entryFee: 150,
        prizePool: 3000,
        maxTeams: 40,
        teams: Array(18).fill({ paid: true, players: [] }),
        status: 'open',
        startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        host: adminUser._id,
        map: 'Blackout',
        rules: 'Top 5 duos advance. Points-based.',
        featured: false,
        region: 'IN',
        tags: ['duo', 'br'],
      },
      {
        title: 'Creator Cup — VortexTV',
        game: 'CODM',
        mode: '5v5 MP',
        entryFee: 0,
        prizePool: 1000,
        maxTeams: 16,
        teams: Array(12).fill({ paid: false, players: [] }),
        status: 'open',
        startsAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
        host: adminUser._id,
        map: 'Raid',
        rules: 'Community fun cup. Subs vs streamer.',
        featured: true,
        region: 'IN',
        tags: ['creator', 'free', '5v5'],
      },
      {
        title: 'Pro League Qualifier Q3',
        game: 'CODM',
        mode: '5v5 MP',
        entryFee: 500,
        prizePool: 15000,
        maxTeams: 24,
        teams: Array(24).fill({ paid: true, players: [] }),
        status: 'live',
        startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
        host: adminUser._id,
        map: 'Raid',
        rules: 'Pro qualifier match rules apply.',
        featured: true,
        region: 'IN',
        tags: ['pro', '5v5', 'qualifier'],
      }
    ]);

    console.log('🌱 Seeding Dispute Reports...');
    await Report.insertMany([
      {
        reporter: playerUser._id,
        reported: users[2]._id, // toxic player
        type: 'toxic',
        description: 'Extreme verbal abuse in public match chat lobby.',
        status: 'pending',
      }
    ]);

    console.log('🌱 Seeding Leaderboard...');
    const currentMonth = new Date().toISOString().slice(0, 7);
    await Leaderboard.insertMany([
      { user: playerUser._id, month: currentMonth, points: 19800, wins: 198, losses: 51, elo: 1980 },
      { user: adminUser._id, month: currentMonth, points: 14200, wins: 142, losses: 38, elo: 1420 },
      { user: users[2]._id, month: currentMonth, points: 500, wins: 12, losses: 22, elo: 1020 }
    ]);

    console.log('🌱 Seeding Recruitment posts...');
    const { RecruitmentPost } = require('./models/index');
    await RecruitmentPost.insertMany([
      { user: playerUser._id, game: 'CODM', role: 'Sniper', rank: 'Legendary', kd: 5.1, availability: '20:00 - 23:00 IST', bio: 'Top ranked sniper looking for tier-1 scrims.', active: true },
      { user: adminUser._id, game: 'Valorant', role: 'IGL', rank: 'Diamond', kd: 3.5, availability: '18:00 - 22:00 IST', bio: 'Strategic shot caller with tournament experience.', active: true },
    ]);

    console.log('🌱 Seeding Messages...');
    await Message.deleteMany({});
    await Message.insertMany([
      {
        sender: playerUser._id, // ZeroX
        recipient: adminUser._id, // Varun
        content: "Hey Varun! Are we playing in the tournament tomorrow?",
        channel: "dm",
        read: false,
      },
      {
        sender: adminUser._id, // Varun
        recipient: playerUser._id, // ZeroX
        content: "Yes, definitely. Make sure the squad is online by 7 PM.",
        channel: "dm",
        read: true,
      }
    ]);

    console.log('🎉 Database seeded successfully!');
    if (require.main === module) {
      process.exit(0);
    }
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    if (require.main === module) {
      process.exit(1);
    }
    throw err;
  }
};

if (require.main === module) {
  seedData();
}

module.exports = seedData;
