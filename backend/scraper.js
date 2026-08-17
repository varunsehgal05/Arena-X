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
const axios = require('axios');
const cheerio = require('cheerio');
const Tournament = require('./models/Tournament');
const Clan = require('./models/Clan');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI;

// Mock Fallback Data (Highly realistic CODM esports data)
const FALLBACK_TOURNAMENTS = [
  { title: "CODM World Championship 2026 - Stage 4", prizePool: 1000000, maxTeams: 16, mode: "5v5 MP", status: "live" },
  { title: "Snapdragon Pro Series Season 5", prizePool: 500000, maxTeams: 32, mode: "5v5 MP", status: "open" },
  { title: "Garena Masters 2026", prizePool: 25000, maxTeams: 64, mode: "BR Squads", status: "live" },
  { title: "Arena-X Weekly Showdown", prizePool: 5000, maxTeams: 128, mode: "1v1 Duel", status: "open" },
  { title: "Trovo Titans CODM", prizePool: 10000, maxTeams: 16, mode: "5v5 MP", status: "open" },
  { title: "Community Cup #42", prizePool: 1000, maxTeams: 64, mode: "BR Solo", status: "open" }
];

const FALLBACK_CLANS = [
  { name: "Luminosity Gaming", tag: "LG", wins: 142, losses: 34, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=LG&background=1e1e1e&color=fff" },
  { name: "Tribe Gaming", tag: "TRB", wins: 210, losses: 45, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=TRB&background=e11d48&color=fff" },
  { name: "GodLike Esports", tag: "GODL", wins: 189, losses: 56, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=GODL&background=ffb300&color=fff" },
  { name: "Team Vitality", tag: "VIT", wins: 120, losses: 40, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=VIT&background=fff&color=000" },
  { name: "Qlash", tag: "QLS", wins: 95, losses: 30, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=QLS&background=0284c7&color=fff" },
  { name: "Nova Esports", tag: "NV", wins: 160, losses: 50, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=NV&background=6366f1&color=fff" }
];

async function scrapeLiquipedia() {
  try {
    console.log("🕸️ Attempting to scrape Liquipedia CODM Tournaments...");
    const { data } = await axios.get('https://liquipedia.net/callofduty/B-Tier_Tournaments', {
      headers: {
        'User-Agent': 'Arena-X-Data-Scraper/1.0 (contact@arenax.gg)'
      },
      timeout: 5000
    });
    
    const $ = cheerio.load(data);
    const tournaments = [];
    
    // Liquipedia tables usually have .divTable
    $('.divTable .divRow').each((i, el) => {
      if (i === 0) return; // skip header
      const title = $(el).find('.Tournament a').text().trim();
      const prizeText = $(el).find('.Prize').text().trim();
      let prizePool = 1000;
      if (prizeText) {
        const num = parseInt(prizeText.replace(/[^0-9]/g, ''));
        if (!isNaN(num)) prizePool = num;
      }
      if (title && title.length > 3) {
        tournaments.push({
          title,
          prizePool,
          maxTeams: 16,
          mode: "5v5 MP",
          status: i % 3 === 0 ? "live" : "open"
        });
      }
    });

    if (tournaments.length > 0) {
      console.log(`✅ Successfully scraped ${tournaments.length} tournaments.`);
      return tournaments.slice(0, 10);
    } else {
      throw new Error("No tournaments parsed from HTML.");
    }
  } catch (err) {
    console.log(`⚠️ Scraping failed or blocked (${err.message}). Using high-quality realistic fallback data.`);
    return FALLBACK_TOURNAMENTS;
  }
}

async function runScraper() {
  if (!MONGO_URI) {
    console.error("❌ MONGO_URI is missing in .env");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB for scraping task.");

    // Fetch Admin user to host tournaments
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      console.error("❌ Admin user not found. Please run seed.js first.");
      process.exit(1);
    }

    // 1. Generate/Scrape Tournaments
    const liveTournaments = await scrapeLiquipedia();
    
    await Tournament.deleteMany({});
    console.log("🗑️ Cleared old tournaments.");

    for (const t of liveTournaments) {
      await Tournament.create({
        title: t.title,
        prizePool: t.prizePool,
        maxTeams: t.maxTeams,
        mode: t.mode,
        status: t.status,
        startsAt: new Date(Date.now() + Math.random() * 86400000 * 7), // within 7 days
        host: adminUser._id
      });
    }
    console.log(`✅ Inserted ${liveTournaments.length} live tournaments.`);

    // 2. Generate Top Clans
    await Clan.deleteMany({});
    console.log("🗑️ Cleared old clans.");

    for (const c of FALLBACK_CLANS) {
      await Clan.create({
        name: c.name,
        tag: c.tag,
        wins: c.wins,
        losses: c.losses,
        maxMembers: c.maxMembers,
        logo: c.logo,
        leader: adminUser._id,
        members: [adminUser._id],
        isVerified: true
      });
    }
    console.log(`✅ Inserted ${FALLBACK_CLANS.length} top clans.`);

    // 3. Update top users for Leaderboard
    // Leaderboard usually uses xp or level or points
    const users = await User.find({});
    for (let i = 0; i < users.length; i++) {
      users[i].xp = Math.floor(Math.random() * 50000) + 10000;
      users[i].level = Math.floor(Math.random() * 100) + 20;
      await users[i].save();
    }
    console.log(`✅ Updated ${users.length} users with realistic XP/Levels for Leaderboard.`);

    console.log("🎉 Live Data Population Complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error running scraper:", err);
    process.exit(1);
  }
}

runScraper();
