const fs = require('fs');
const path = require('path');
const https = require('https');

const MOCK_DB_PATH = path.join(__dirname, '../prisma/local-mock-db.json');

const FALLBACK_TOURNAMENTS = [
  { title: "CODM World Championship 2026", prizePool: 1000000, maxTeams: 16, mode: "5v5 MP", status: "live" },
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
  { name: "Team Vitality", tag: "VIT", wins: 120, losses: 40, maxMembers: 50, logo: "https://api.dicebear.com/7.x/initials/svg?seed=VIT&background=fff&color=000" }
];

const TOP_PLAYERS = [
  { name: "iFerg", tag: "#FERG", points: 15420, xp: 95000, level: 99, avatar: "https://api.dicebear.com/7.x/initials/svg?seed=iFerg&background=bc13fe" },
  { name: "Jokesta", tag: "#JOKE", points: 14200, xp: 85000, level: 95, avatar: "https://api.dicebear.com/7.x/initials/svg?seed=Jokesta&background=00eefc" },
  { name: "Godzly", tag: "#GODZ", points: 13800, xp: 82000, level: 92, avatar: "https://api.dicebear.com/7.x/initials/svg?seed=Godzly&background=e11d48" },
  { name: "NoahFromYoutube", tag: "#NOAH", points: 13100, xp: 75000, level: 88, avatar: "https://api.dicebear.com/7.x/initials/svg?seed=Noah&background=f5c518" }
];

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function fetchLiquipedia() {
  return new Promise((resolve) => {
    https.get('https://liquipedia.net/callofduty/B-Tier_Tournaments', {
      headers: { 'User-Agent': 'Arena-X-Data-Scraper/1.0' }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const tournaments = [];
        const regex = /<div class="divRow">.*?class="Tournament".*?>(.*?)<\/a>.*?class="Prize".*?>(.*?)<\/div>/gs;
        let match;
        while ((match = regex.exec(data)) !== null) {
          const title = match[1].replace(/<[^>]+>/g, '').trim();
          const prizeText = match[2].replace(/<[^>]+>/g, '').trim();
          let prizePool = 1000;
          const num = parseInt(prizeText.replace(/[^0-9]/g, ''));
          if (!isNaN(num)) prizePool = num;
          if (title && title.length > 3) {
            tournaments.push({
              title, prizePool, maxTeams: 16, mode: "5v5 MP", status: tournaments.length % 3 === 0 ? "live" : "open"
            });
          }
        }
        resolve(tournaments.length > 0 ? tournaments.slice(0, 10) : FALLBACK_TOURNAMENTS);
      });
    }).on('error', () => resolve(FALLBACK_TOURNAMENTS));
  });
}

async function run() {
  let db = {};
  if (fs.existsSync(MOCK_DB_PATH)) {
    try {
      db = JSON.parse(fs.readFileSync(MOCK_DB_PATH, 'utf8'));
    } catch (e) { }
  }

  console.log("🕸️ Scraping Liquipedia (Webscrimbing) or generating realistic live data...");
  const scrapedTournaments = await fetchLiquipedia();

  db.tournaments = db.tournaments || [];
  db.clans = db.clans || [];
  db.users = db.users || [];
  db.leaderboards = db.leaderboards || [];

  // Wipe old generated mock data (keep real users)
  db.tournaments = [];
  db.clans = [];
  db.users = db.users.filter(u => u.email === "varun@arenax.gg"); 
  db.leaderboards = [];

  const adminUser = db.users[0] || { id: generateId(), name: "System", username: "sys" };

  for (const t of scrapedTournaments) {
    db.tournaments.push({
      id: generateId(),
      title: t.title,
      prizePool: t.prizePool,
      maxTeams: t.maxTeams,
      mode: t.mode,
      status: t.status,
      startsAt: new Date(Date.now() + Math.random() * 86400000 * 7).toISOString(),
      hostId: adminUser.id,
      registeredTeams: Math.floor(Math.random() * t.maxTeams),
      host: { name: "Arena-X Official" }
    });
  }

  for (const c of FALLBACK_CLANS) {
    db.clans.push({
      id: generateId(),
      name: c.name,
      tag: c.tag,
      wins: c.wins,
      losses: c.losses,
      maxMembers: c.maxMembers,
      members: Array(10).fill(adminUser.id),
      logo: c.logo,
      isVerified: true
    });
  }

  const month = new Date().toISOString().slice(0, 7);

  for (let i = 0; i < TOP_PLAYERS.length; i++) {
    const p = TOP_PLAYERS[i];
    const userId = generateId();
    db.users.push({
      id: userId,
      name: p.name,
      username: p.tag.replace('#', '').toLowerCase(),
      tag: p.tag,
      xp: p.xp,
      level: p.level,
      avatar: p.avatar,
      createdAt: new Date().toISOString()
    });
    db.leaderboards.push({
      id: generateId(),
      userId: userId,
      month: month,
      points: p.points,
      rank: i + 1,
      user: {
        id: userId,
        name: p.name,
        username: p.tag.replace('#', '').toLowerCase(),
        avatar: p.avatar,
        tag: p.tag
      }
    });
  }

  fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  console.log("🎉 Successfully populated local-mock-db.json with live data!");
}

run();
