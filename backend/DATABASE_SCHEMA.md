# Arena X - Database Schema & Optimization Guide

## Current Architecture

We're using both **MongoDB** and **PostgreSQL**:
- **MongoDB**: Stores user profiles, chats, clips, messages
- **PostgreSQL**: Stores authentication/authorization data (source of truth)

⚠️ **Future Migration**: Consolidate to PostgreSQL using Prisma ORM

## MongoDB Indexes (CRITICAL for Performance)

Add these indexes to avoid O(n) scans:

```javascript
// User indexes
db.users.createIndex({ email: 1 }, { unique: true, sparse: true });
db.users.createIndex({ phone: 1 }, { unique: true, sparse: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ createdAt: -1 }); // Leaderboard, feed
db.users.createIndex({ stats.wins: -1, stats.losses: -1 }); // Leaderboard ranking
db.users.createIndex({ role: 1 });
db.users.createIndex({ banned: 1 });
db.users.createIndex({ clan: 1 }); // Find clan members
db.users.createIndex({ "conductRecord.bansReceived": 1 });

// Messages/Chats
db.messages.createIndex({ senderId: 1, createdAt: -1 });
db.messages.createIndex({ recipientId: 1, createdAt: -1 });
db.messages.createIndex({ clanId: 1, createdAt: -1 });
db.messages.createIndex({ groupId: 1, createdAt: -1 });
db.messages.createIndex({ createdAt: -1 }, { expireAfterSeconds: 2592000 }); // TTL: 30 days

// Clans
db.clans.createIndex({ tag: 1 }, { unique: true });
db.clans.createIndex({ leader: 1 });
db.clans.createIndex({ members: 1 });
db.clans.createIndex({ createdAt: -1 });

// Tournaments
db.tournaments.createIndex({ status: 1, startsAt: 1 });
db.tournaments.createIndex({ host: 1 });
db.tournaments.createIndex({ participants: 1 });
db.tournaments.createIndex({ createdAt: -1 });

// Clips
db.clips.createIndex({ creator: 1, createdAt: -1 });
db.clips.createIndex({ likes: 1 });
db.clips.createIndex({ views: -1 }); // Popular clips
db.clips.createIndex({ createdAt: -1 }, { expireAfterSeconds: 7776000 }); // TTL: 90 days

// Communities/Posts
db.communities.createIndex({ name: 1 }, { unique: true });
db.communities.createIndex({ createdAt: -1 });
db.posts.createIndex({ communityId: 1, createdAt: -1 });
db.posts.createIndex({ authorId: 1, createdAt: -1 });
```

## PostgreSQL Schema

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(15) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'player',
  banned BOOLEAN DEFAULT false,
  banned_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_banned ON users(banned);
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

## Query Optimization Tips

### 1. Pagination (Always use!)
```javascript
// ❌ BAD - Returns ALL leaderboard
const users = await User.find().sort({ 'stats.wins': -1 });

// ✅ GOOD - Paginated
const page = req.query.page || 1;
const limit = 20;
const skip = (page - 1) * limit;
const users = await User.find()
  .sort({ 'stats.wins': -1 })
  .limit(limit)
  .skip(skip)
  .lean(); // Don't hydrate full mongoose objects
```

### 2. Select Only Needed Fields
```javascript
// ❌ BAD - Gets everything
const users = await User.find();

// ✅ GOOD - Select specific fields
const users = await User.find()
  .select('username avatar stats.wins stats.losses')
  .lean();
```

### 3. Use Aggregation Pipeline for Complex Queries
```javascript
// ✅ Efficient leaderboard with pagination
const leaderboard = await User.aggregate([
  { $match: { banned: false } },
  { $sort: { 'stats.wins': -1, 'stats.losses': 1 } },
  { $skip: (page - 1) * 20 },
  { $limit: 20 },
  { $project: { username: 1, avatar: 1, stats: 1, reputation: 1 } }
]);
```

### 4. Use Transactions for Related Updates
```javascript
// ✅ Atomic tournament completion
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    await Tournament.updateOne({ _id }, { status: 'completed' }, { session });
    await User.updateMany(
      { _id: { $in: winners } },
      { $inc: { 'stats.wins': 1, 'stats.earnings': prizePool / winners.length } },
      { session }
    );
  });
} finally {
  await session.endSession();
}
```

## Monitoring Queries

```javascript
// Enable MongoDB profiler
db.setProfilingLevel(1, { slowms: 100 }); // Log queries taking >100ms

// Check slow queries
db.system.profile.find().sort({ ts: -1 }).limit(5).pretty();

// Explain a query
db.users.find({ email: "test@example.com" }).explain("executionStats");
```

## Caching Strategy

```javascript
// Use Redis for frequently accessed data
const redis = require('redis');
const client = redis.createClient();

// Cache leaderboard for 5 minutes
app.get('/api/leaderboard', async (req, res) => {
  const cached = await client.get('leaderboard');
  if (cached) return res.json(JSON.parse(cached));

  const data = await getLeaderboard();
  await client.setEx('leaderboard', 300, JSON.stringify(data));
  res.json(data);
});
```

## Backup Strategy

```bash
# MongoDB backup
mongodump --uri "mongodb://user:pass@host/db" --archive=backup.archive

# MongoDB restore
mongorestore --archive=backup.archive

# Schedule with cron
0 2 * * * /home/ubuntu/backup_db.sh # Daily at 2 AM
```

## Performance Targets

- **API Response Time**: <200ms (p95)
- **Database Query**: <50ms (p95)
- **Leaderboard Load**: <100ms for 10k users
- **Message Search**: <500ms for 1M messages
