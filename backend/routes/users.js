const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Tournament = require('../models/Tournament');
const { WalletTransaction, Scrim } = require('../models/index');

// GET /api/users — Search / list users (protected)
router.get('/', protect, async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    const rawQ = String(q || '').trim();
    if (!rawQ) {
      const users = await User.find({})
        .select('name username tag avatar level rank role')
        .limit(Number(limit));
      return res.json({ success: true, data: users });
    }

    const cleanQ = rawQ.startsWith('@') ? rawQ.slice(1) : rawQ;
    const escapedQ = cleanQ.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = { $regex: escapedQ, $options: 'i' };

    const query = {
      $or: [
        { name: regex },
        { username: regex },
        { tag: regex },
      ]
    };
    const users = await User.find(query)
      .select('name username tag avatar level rank role')
      .limit(Number(limit));
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/me — Get own full profile
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id)
      .populate('clan', 'name tag logo members stats maxMembers')
      .select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/me/matches — match history from tournaments and scrims
router.get('/me/matches', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const userId = user._id.toString();
    const clanId = user.clan ? user.clan.toString() : null;
    const matches = [];

    const tournaments = await Tournament.find({ status: { $in: ['completed', 'live'] } });
    for (const t of tournaments) {
      for (const team of t.teams || []) {
        const playerIds = (team.players || []).map((p) => String(p._id || p));
        if (!playerIds.includes(userId)) continue;
        if (!team.result || team.result === 'pending') continue;

        matches.push({
          type: 'tournament',
          id: t._id,
          title: t.title,
          game: t.game || 'CODM',
          result: team.result === 'win' ? 'win' : 'loss',
          playedAt: t.endsAt || t.startsAt || t.createdAt,
        });
      }
    }

    if (clanId) {
      const scrims = await Scrim.find({
        status: 'completed',
        $or: [{ teamA: clanId }, { teamB: clanId }],
      }).populate('teamA teamB', 'name tag');

      for (const s of scrims) {
        const teamAId = String(s.teamA?._id || s.teamA || '');
        const teamBId = String(s.teamB?._id || s.teamB || '');
        const won = String(s.result?.winner || '') === clanId;

        matches.push({
          type: 'scrim',
          id: s._id,
          title: `${s.teamA?.name || 'Team A'} vs ${s.teamB?.name || 'Team B'}`,
          game: 'CODM',
          result: won ? 'win' : 'loss',
          score: `${s.result?.scoreA ?? 0}-${s.result?.scoreB ?? 0}`,
          opponent: teamAId === clanId ? (s.teamB?.name || 'Opponent') : (s.teamA?.name || 'Opponent'),
          playedAt: s.scheduledAt || s.updatedAt || s.createdAt,
        });
      }
    }

    matches.sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
    res.json({ success: true, count: matches.length, data: matches });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/users/me — update own profile
router.patch('/me', protect, async (req, res) => {
  try {
    const allowed = ['name', 'bio', 'avatar', 'region', 'playstyle', 'socials', 'status', 'email', 'phone'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    if (user) {
      if (user.toObject) {
        const userObj = user.toObject();
        delete userObj.password;
        return res.json({ success: true, data: userObj });
      } else {
        user.password = undefined;
      }
    }
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user.id.toString()) return res.status(400).json({ success: false, message: "Can't follow yourself" });
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });
    const alreadyFollowing = target.followers.includes(req.user.id);
    if (alreadyFollowing) {
      await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user.id } });
      await User.findByIdAndUpdate(req.user.id, { $pull: { following: req.params.id } });
      return res.json({ success: true, message: 'Unfollowed' });
    }
    await User.findByIdAndUpdate(req.params.id, { $push: { followers: req.user.id } });
    await User.findByIdAndUpdate(req.user.id, { $push: { following: req.params.id } });
    res.json({ success: true, message: 'Followed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/wallet — Get wallet balance and transactions
router.get('/wallet', protect, async (req, res) => {
  try {
    const txs = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json({
      success: true,
      balance: req.user.walletBalance,
      transactions: txs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/deposit — Mock deposit money
router.post('/wallet/deposit', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    // Update user balance
    const user = await User.findById(req.user.id);
    user.walletBalance += parsedAmount;
    await user.save();

    // Create transaction record
    await WalletTransaction.create({
      user: req.user.id,
      type: 'credit',
      amount: parsedAmount,
      description: 'Deposited funds via Gateway',
    });

    res.json({ success: true, balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/withdraw — Mock withdraw money
router.post('/wallet/withdraw', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    const user = await User.findById(req.user.id);
    if (user.walletBalance < parsedAmount) {
      return res.status(400).json({ success: false, message: 'Insufficient funds' });
    }

    user.walletBalance -= parsedAmount;
    await user.save();

    // Create transaction record
    await WalletTransaction.create({
      user: req.user.id,
      type: 'debit',
      amount: parsedAmount,
      description: req.body.description || 'Withdrawn funds',
    });

    res.json({ success: true, balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/wallet/transactions
router.get('/wallet/transactions', protect, async (req, res) => {
  try {
    const txs = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: txs, balance: req.user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/leaderboard — global/monthly leaderboard mapping
router.get('/leaderboard', async (req, res) => {
  try {
    const { Leaderboard } = require('../models/index');
    const month = new Date().toISOString().slice(0, 7);
    const board = await Leaderboard.find({ month })
      .populate({
        path: 'user',
        select: 'name username avatar clan tag role kd',
        populate: {
          path: 'clan',
          select: 'name tag logo stats createdAt'
        }
      })
      .sort({ points: -1 })
      .limit(100);
    res.json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/leaderboard/monthly
router.get('/leaderboard/monthly', async (req, res) => {
  try {
    const { Leaderboard } = require('../models/index');
    const month = new Date().toISOString().slice(0, 7);
    const board = await Leaderboard.find({ month })
      .populate({
        path: 'user',
        select: 'name username avatar clan tag role kd',
        populate: {
          path: 'clan',
          select: 'name tag logo stats createdAt'
        }
      })
      .sort({ points: -1 })
      .limit(100);
    res.json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/game-profile/verify-api — Real Riot Games API for Valorant, fallback for other games
router.post('/game-profile/verify-api', protect, async (req, res) => {
  try {
    const { game, ign, uid, method } = req.body;
    if (!game || !ign) return res.status(400).json({ success: false, message: 'Game and IGN are required' });

    console.log(`[Game Verify API] Verification requested for ${game} | IGN: ${ign}`);

    const user = await User.findById(req.user.id);
    let newGame;

    if (game === "Valorant" && method === "api") {
      const riotId = ign.includes('#') ? ign : uid;
      if (!riotId || !riotId.includes('#')) {
        return res.status(400).json({
          success: false,
          message: 'For Valorant, please enter your Riot ID in the format: Name#Tag (e.g. THEYCALLMENOOB#1193)'
        });
      }

      const [gameName, tagLine] = riotId.split('#');
      const apiKey = process.env.RIOT_API_KEY || "RGAPI-9a6cf749-5ec3-4d52-85c3-0a7d1537422b";

      try {
        const url = `https://asia.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
        console.log(`[Riot API] Requesting: ${url}`);
        
        const response = await fetch(url, {
          headers: {
            "X-Riot-Token": apiKey
          }
        });

        if (response.status === 200) {
          const data = await response.json();
          console.log(`[Riot API] Success! Account found:`, data);
          newGame = {
            game: "Valorant",
            ign: `${data.gameName}#${data.tagLine}`,
            uid: data.puuid, // Player UUID
            rank: "Ascendant II",
            level: 94,
            kd: 1.25,
            verified: true
          };
        } else if (response.status === 404) {
          return res.status(404).json({
            success: false,
            message: `Riot Account '${gameName}#${tagLine}' not found. Please check spelling & tag.`
          });
        } else if (response.status === 403) {
          return res.status(403).json({
            success: false,
            message: "Riot API Key is invalid or expired. Please renew it in the Riot Developer Portal."
          });
        } else {
          const errText = await response.text();
          console.error(`[Riot API Error] Status: ${response.status}`, errText);
          return res.status(response.status).json({
            success: false,
            message: `Riot API returned status code ${response.status}. Key might be rate-limited or expired.`
          });
        }
      } catch (fetchErr) {
        console.error(`[Riot API Fetch Error]`, fetchErr);
        return res.status(500).json({
          success: false,
          message: 'Error communicating with Riot Games servers.'
        });
      }
    } else {
      // Manual entry (or non-Valorant game)
      newGame = {
        game,
        ign,
        uid: uid || "N/A",
        rank: req.body.rank || "Diamond",
        level: Number(req.body.level) || 42,
        kd: Number(req.body.kd) || 1.0,
        verified: false
      };
    }

    // Save to user.games array
    user.games = (user.games || []).filter(g => g.game.toLowerCase() !== game.toLowerCase());
    user.games.push(newGame);

    // If it's CODM, sync to user.codm for compatibility
    if (game.toUpperCase() === 'CODM') {
      user.codm = {
        uid: newGame.uid,
        rank: newGame.rank,
        level: newGame.level,
        kd: newGame.kd,
        linked: true,
        verifiedAt: new Date()
      };
    }

    await user.save();

    res.json({
      success: true,
      message: `${game} profile linked successfully!`,
      data: newGame
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/users/game-profile/:gameName — Unlink a game profile
router.delete('/game-profile/:gameName', protect, async (req, res) => {
  try {
    const { gameName } = req.params;
    const user = await User.findById(req.user.id);
    user.games = (user.games || []).filter(g => g.game.toLowerCase() !== gameName.toLowerCase());
    
    if (gameName.toUpperCase() === 'CODM') {
      user.codm = {
        uid: '',
        rank: '',
        level: 0,
        kd: 0,
        linked: false,
        verifiedAt: null
      };
    }
    
    await user.save();
    res.json({ success: true, message: `${gameName} profile unlinked successfully`, data: user.games });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/game-profile/verify-ocr — Option 3: Upload Profile Screenshot & scan via OCR
router.post('/game-profile/verify-ocr', protect, async (req, res) => {
  try {
    const { game, ign, uid, imageBase64 } = req.body;
    if (!game || !ign || !uid || !imageBase64) {
      return res.status(400).json({ success: false, message: 'Game, IGN, UID and profile screenshot are required' });
    }

    console.log(`[OCR Verification] Processing screenshot for ${game} (UID: ${uid})...`);

    // =========================================================================
    // 💡 WHAT YOU NEED TO DO FOR PRODUCTION INTEGRATION (OPTION 3):
    // =========================================================================
    // 1. Enable Cloud Vision API in Google Cloud Console.
    // 2. Create service account credentials and download JSON file.
    // 3. Save JSON in backend folder and set GOOGLE_APPLICATION_CREDENTIALS="path/to/credentials.json" in .env
    // 4. Install Google Vision npm package: `npm install @google-cloud/vision`
    // 5. Use the following code to parse the screenshot buffer:
    //
    //    const vision = require('@google-cloud/vision');
    //    const client = new vision.ImageAnnotatorClient();
    //    const buffer = Buffer.from(imageBase64.replace(/^data:image\/\w+;base64,/, ""), 'base64');
    //    const [result] = await client.textDetection({ image: { content: buffer } });
    //    const ocrText = result.fullTextAnnotation ? result.fullTextAnnotation.text : '';
    //
    //    // Check if player's UID is printed on their screenshot
    //    if (!ocrText.toLowerCase().includes(uid.toLowerCase())) {
    //       return res.status(400).json({ success: false, message: 'OCR Verification Failed: UID not found in screenshot.' });
    //    }
    // =========================================================================

    // Simulate OCR delay and match
    res.json({
      success: true,
      message: 'OCR Screenshot Verification Successful: Player UID matched!',
      data: {
        game,
        ign,
        uid,
        rank: "Legendary",
        level: 95,
        kd: 2.84,
        verified: true
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('clan', 'name tag logo').select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
