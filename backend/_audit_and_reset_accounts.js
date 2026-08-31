/**
 * One-off: inspect Atlas, then keep exactly 4 accounts.
 * Run from backend/ after mongoose is available.
 */
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const URIS = [
  process.env.MONGO_URI,
  'mongodb+srv://arenax_user:Mama2Sehgal05@cluster0.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority',
  'mongodb://arenax_user:Mama2Sehgal05@ac-4zane8j-shard-00-00.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-01.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-02.zne7hfh.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-4zane8j-shard-0&authSource=admin&retryWrites=true&w=majority',
  'mongodb://arenax_user:Mama2Sehgal05@ac-4zane8j-shard-00-00.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-01.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-02.zne7hfh.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-11f41a-shard-0&authSource=admin&retryWrites=true&w=majority',
].filter(Boolean);

const CONNECT_OPTS = {
  serverSelectionTimeoutMS: 25000,
  connectTimeoutMS: 25000,
  socketTimeoutMS: 60000,
};

function prismaUser(u, hashedPassword, extra = {}) {
  return {
    id: u._id,
    name: u.name,
    username: u.username,
    tag: u.tag,
    email: u.email,
    password: hashedPassword,
    role: extra.prismaRole,
    registrationStatus: 'COMPLETE',
    avatar: '',
    region: 'IN',
    playstyle: extra.playstyle || '',
    status: 'ONLINE',
    level: extra.level || 1,
    xp: extra.xp || 0,
    reputation: extra.reputation || 50,
    wins: 0,
    losses: 0,
    tournaments: 0,
    earnings: 0,
    teamsLeft: 0,
    bansReceived: 0,
    reportsAgainst: 0,
    tournamentsForfeited: 0,
    warnings: 0,
    isEmailVerified: true,
    isPhoneVerified: extra.isPhoneVerified || false,
    verified: extra.verified || false,
    twoFactorEnabled: false,
    loginAttempts: 0,
    banned: false,
    creatorStatus: 'NONE',
    isCreator: false,
    pfpApprovalStatus: 'approved',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function mongoUser(partial) {
  return {
    _id: new mongoose.Types.ObjectId().toString(),
    avatar: '',
    region: 'IN',
    status: 'online',
    banned: false,
    twoFactorEnabled: false,
    loginAttempts: 0,
    isCreator: false,
    creatorStatus: 'none',
    pfpApprovalStatus: 'approved',
    stats: { wins: 0, losses: 0, tournaments: 0, earnings: 0 },
    conductRecord: { teamsLeft: 0, bansReceived: 0, reportsAgainst: 0, tournamentsForfeited: 0, warnings: 0 },
    achievements: [],
    games: [],
    followers: [],
    following: [],
    blockedUsers: [],
    acceptedChats: [],
    ignoredChats: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...partial,
  };
}

async function connect() {
  let lastErr;
  for (const uri of URIS) {
    try {
      const safe = uri.replace(/:([^:@]+)@/, ':***@');
      console.log('Trying', safe);
      await mongoose.connect(uri, CONNECT_OPTS);
      console.log('CONNECTED host=', mongoose.connection.host, 'db=', mongoose.connection.name);
      return;
    } catch (err) {
      lastErr = err;
      console.log('FAIL', err.message);
      try { await mongoose.disconnect(); } catch (_) {}
    }
  }
  throw lastErr;
}

async function inspect(db) {
  const cols = await db.listCollections().toArray();
  console.log('\n=== COLLECTIONS ===');
  const summary = [];
  for (const col of cols) {
    const count = await db.collection(col.name).countDocuments();
    summary.push({ name: col.name, count });
    console.log(`  ${col.name}: ${count}`);
  }

  const userCols = ['users', 'User', 'user'];
  for (const name of userCols) {
    if (!cols.some((c) => c.name === name)) continue;
    const users = await db.collection(name).find({}, {
      projection: { email: 1, username: 1, role: 1, name: 1, banned: 1, walletBalance: 1, isEmailVerified: 1 },
    }).toArray();
    console.log(`\n=== ${name} (${users.length}) ===`);
    for (const u of users) {
      console.log(JSON.stringify({
        email: u.email,
        username: u.username,
        role: u.role,
        name: u.name,
        banned: u.banned,
        walletBalance: u.walletBalance,
      }));
    }
  }

  const mock = await db.collection('prismamockdbs').findOne({ key: 'arena_x_mock_db' });
  if (mock && mock.data && Array.isArray(mock.data.users)) {
    console.log(`\n=== prismamockdbs.users (${mock.data.users.length}) ===`);
    for (const u of mock.data.users) {
      console.log(JSON.stringify({ email: u.email, username: u.username, role: u.role, name: u.name }));
    }
    const keys = Object.keys(mock.data);
    console.log('prisma mock keys:', keys.map((k) => `${k}:${Array.isArray(mock.data[k]) ? mock.data[k].length : typeof mock.data[k]}`).join(', '));
  } else {
    console.log('\n=== prismamockdbs: none or empty ===');
  }

  return summary;
}

async function reset(db) {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = mongoUser({
    name: 'Arena X Admin',
    username: 'admin',
    tag: '#ADMINX',
    email: 'arenaxgamingworld@gmail.com',
    password: hashedPassword,
    role: 'admin',
    level: 50,
    xp: 10000,
    reputation: 95,
    walletBalance: 0,
    playstyle: 'Strategic',
    verified: true,
    isEmailVerified: true,
    isPhoneVerified: true,
  });
  const subAdmin = mongoUser({
    name: 'Arena X Sub Admin',
    username: 'subadmin',
    tag: '#SUBADM',
    email: 'arenaxgamingworld+subadmin@gmail.com',
    password: hashedPassword,
    role: 'sub_admin',
    level: 25,
    xp: 2000,
    reputation: 80,
    walletBalance: 0,
    playstyle: 'Support',
    verified: true,
    isEmailVerified: true,
    isPhoneVerified: true,
  });
  const user = mongoUser({
    name: 'Arena X User',
    username: 'user',
    tag: '#USER01',
    email: 'arenaxgamingworld+user@gmail.com',
    password: hashedPassword,
    role: 'player',
    level: 5,
    xp: 100,
    reputation: 50,
    walletBalance: 0,
    playstyle: 'Casual',
    verified: false,
    isEmailVerified: true,
    isPhoneVerified: false,
  });
  const test = mongoUser({
    name: 'Arena X Test',
    username: 'test',
    tag: '#TEST01',
    email: 'arenaxgamingworld+test@gmail.com',
    password: hashedPassword,
    role: 'player',
    level: 1,
    xp: 0,
    reputation: 50,
    walletBalance: 0,
    playstyle: 'Casual',
    verified: false,
    isEmailVerified: true,
    isPhoneVerified: false,
  });

  console.log('\n=== WIPING ALL COLLECTIONS ===');
  const collections = await db.listCollections().toArray();
  for (const col of collections) {
    if (col.name.startsWith('system.')) continue;
    const res = await db.collection(col.name).deleteMany({});
    console.log(`  cleared ${col.name}: ${res.deletedCount}`);
  }

  await db.collection('users').insertMany([admin, subAdmin, user, test]);
  console.log('inserted 4 users into users');

  const prismaMockData = {
    users: [
      prismaUser(admin, hashedPassword, { prismaRole: 'ADMIN', playstyle: 'Strategic', level: 50, xp: 10000, reputation: 95, verified: true, isPhoneVerified: true }),
      prismaUser(subAdmin, hashedPassword, { prismaRole: 'SUB_ADMIN', playstyle: 'Support', level: 25, xp: 2000, reputation: 80, verified: true, isPhoneVerified: true }),
      prismaUser(user, hashedPassword, { prismaRole: 'PLAYER', playstyle: 'Casual', level: 5, xp: 100, reputation: 50 }),
      prismaUser(test, hashedPassword, { prismaRole: 'PLAYER', playstyle: 'Casual', level: 1, xp: 0, reputation: 50 }),
    ],
    wallets: [
      { id: 'wallet_admin_' + admin._id, userId: admin._id, balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'wallet_sub_' + subAdmin._id, userId: subAdmin._id, balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'wallet_user_' + user._id, userId: user._id, balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'wallet_test_' + test._id, userId: test._id, balance: '0.00', version: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ],
    tournaments: [],
    tournamentTeams: [],
    matchs: [],
    transactions: [],
    deposits: [],
    withdrawals: [],
    otps: [],
    refreshTokens: [],
    devices: [],
    notifications: [],
    gameProfiles: [],
    achievements: [],
    messages: [],
    chats: [],
    clans: [],
    clanMembers: [],
    communitys: [],
    communityMembers: [],
    posts: [],
    likes: [],
    comments: [],
    clips: [],
    clipReactions: [],
    clipReports: [],
    scrims: [],
    reports: [],
    leaderboards: [],
    recruitmentPosts: [],
    auditLogs: [],
    chatViolations: [],
    blockedUsers: [],
    prizeDistributions: [],
    banAppeals: [],
    commentaryBookings: [],
  };

  await db.collection('prismamockdbs').updateOne(
    { key: 'arena_x_mock_db' },
    { $set: { key: 'arena_x_mock_db', data: prismaMockData, updatedAt: new Date() } },
    { upsert: true }
  );
  console.log('synced prismamockdbs');
}

async function main() {
  await connect();
  const db = mongoose.connection.db;
  console.log('\n######## BEFORE ########');
  await inspect(db);
  await reset(db);
  console.log('\n######## AFTER ########');
  await inspect(db);
  await mongoose.disconnect();
  console.log('done');
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exit(1);
});
