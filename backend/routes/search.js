const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Clan = require('../models/Clan');
const Tournament = require('../models/Tournament');

const { z } = require('zod');

const searchSchema = z.object({
  q: z.string().max(100, "Search query is too long").default(''),
  type: z.enum(['all', 'clan', 'people', 'pro', 'creator', 'user']).default('all'),
  limit: z.preprocess((val) => Number(val) || 30, z.number().int().min(1).max(50).default(30))
});

// GET /api/search?q=&type=all|clan|people|pro|creator
router.get('/', async (req, res) => {
  try {
    const validated = searchSchema.safeParse(req.query);
    if (!validated.success) {
      return res.status(400).json({ success: false, message: 'Invalid query parameters', errors: validated.error.errors });
    }
    const { q, type, limit } = validated.data;
    const rawQuery = q.trim();
    const results = [];

    if (!rawQuery) {
      return res.json({ success: true, data: [] });
    }

    // Strip leading '@' for matching
    const cleanQuery = rawQuery.startsWith('@') ? rawQuery.slice(1) : rawQuery;
    const escapedQuery = cleanQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = { $regex: escapedQuery, $options: 'i' };
    const max = limit;

    if (type === 'all' || type === 'clan') {
      const clans = await Clan.find({
        $or: [{ name: regex }, { tag: regex }],
        banned: { $ne: true },
      })
        .populate('leader', 'name username')
        .limit(max);

      for (const c of clans) {
        results.push({
          id: c._id,
          type: 'clan',
          name: c.name,
          tag: c.tag,
          members: `${c.members?.length || 0}/${c.maxMembers || 25}`,
          rank: c.stats?.rank ? `#${c.stats.rank}` : '—',
          winRate: c.stats?.winRate ? `${c.stats.winRate}%` : '—',
          logo: c.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.tag || c.name)}&background=bc13fe&color=fff`,
        });
      }
    }

    if (type === 'all' || type === 'people' || type === 'pro' || type === 'creator' || type === 'user') {
      const userQuery = {
        $or: [{ name: regex }, { username: regex }, { tag: regex }],
        banned: { $ne: true },
      };

      if (type === 'pro') {
        userQuery['stats.wins'] = { $gte: 50 };
      } else if (type === 'creator') {
        userQuery.isCreator = true;
      } else if (type === 'people' || type === 'user') {
        userQuery.isCreator = { $ne: true };
      }

      const users = await User.find(userQuery)
        .select('name username tag avatar level role stats isCreator socials codm.rank')
        .limit(max);

      for (const u of users) {
        let itemType = 'people';
        if (u.isCreator) {
          itemType = 'creator';
        } else if ((u.stats?.wins || 0) >= 50) {
          itemType = 'pro';
        }

        if (type !== 'all' && type !== 'user' && itemType !== type) continue;

        if (itemType === 'creator') {
          results.push({
            id: u._id,
            _id: u._id,

            username: u.username,
            type: 'creator',
            name: u.name,
            platform: u.socials?.youtube ? 'YouTube' : u.socials?.twitch ? 'Twitch' : 'Social',
            subscribers: u.followers?.length ? `${u.followers.length}` : '—',
            game: u.codm?.rank ? 'CODM' : 'Multi-game',
            avatar: u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`,
          });
        } else {
          results.push({
            id: u._id,
            _id: u._id,
            username: u.username,
            type: itemType,
            name: u.name,
            tag: u.tag,
            level: u.level,
            role: u.role === 'admin' ? 'Player / Admin' : 'Player',
            rank: u.codm?.rank || 'Unranked',
            rankIcon: '💎',
            avatar: u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`,
          });
        }
      }
    }

    if (type === 'all') {
      const tournaments = await Tournament.find({ title: regex })
        .populate('host', 'name')
        .limit(10);

      for (const t of tournaments) {
        results.push({
          id: t._id,
          type: 'tournament',
          name: t.title,
          game: t.game,
          prizePool: t.prizePool,
          status: t.status,
          logo: `https://ui-avatars.com/api/?name=T&background=ffd700&color=000`,
        });
      }
    }

    res.json({ success: true, data: results.slice(0, max) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
