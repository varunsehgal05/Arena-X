import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  try {
    const mongoUri = "mongodb+srv://arenax_user:Mama2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X";

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
    const db = mongoose.connection.db;
    if (!db) {
      return NextResponse.json({ success: false, error: "Database not connected" });
    }

    // 1. Clear existing collections
    await db.collection('users').deleteMany({});
    await db.collection('clans').deleteMany({});
    await db.collection('tournaments').deleteMany({});
    await db.collection('scrims').deleteMany({});
    await db.collection('reports').deleteMany({});
    await db.collection('leaderboards').deleteMany({});
    await db.collection('recruitment_posts').deleteMany({});
    await db.collection('messages').deleteMany({});

    // 2. Define IDs
    const u1Id = '60b7e0000000000000000001';
    const u2Id = '60b7e0000000000000000002';
    const u3Id = '60b7e0000000000000000003';
    const shadowOpsId = new mongoose.Types.ObjectId('60b7e0000000000000000011');
    const neonWolvesId = new mongoose.Types.ObjectId('60b7e0000000000000000012');

    // 3. Hash password
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('password123', 10);

    // 4. Insert Users
    await db.collection('users').insertMany([
      {
        _id: u1Id,
        name: 'Varun',
        username: 'varunx',
        tag: '#A52F8D',
        email: 'varun@arenax.gg',
        password: hashedPassword,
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
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        _id: u2Id,
        name: 'ZeroX',
        username: 'zerox',
        tag: '#B73K2P',
        email: 'zero@arenax.gg',
        password: hashedPassword,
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
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        _id: u3Id,
        name: 'toxic_CODM',
        username: 'toxic_codm',
        tag: '#T10G2Y',
        email: 'toxic@arenax.gg',
        password: hashedPassword,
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
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ]);

    // 5. Insert Clans
    await db.collection('clans').insertMany([
      {
        _id: shadowOpsId,
        name: 'SHADOW OPS',
        tag: '[SHD]',
        logo: 'https://ui-avatars.com/api/?name=SHD&background=bc13fe&color=fff',
        description: 'Elite squad. Only top players. Win-first mentality.',
        leader: u1Id,
        members: [u1Id],
        maxMembers: 25,
        stats: { wins: 142, losses: 38, points: 1420 },
        region: 'IN',
        status: 'approved',
        recruiting: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        _id: neonWolvesId,
        name: 'NEON WOLVES',
        tag: '[NWF]',
        logo: 'https://ui-avatars.com/api/?name=NWF&background=00eefc&color=000',
        description: 'Season 6 Champions. The wolves are always hunting.',
        leader: u2Id,
        members: [u2Id],
        maxMembers: 25,
        stats: { wins: 198, losses: 51, points: 1980 },
        region: 'IN',
        status: 'pending',
        recruiting: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ]);

    // Update clan references on user
    await db.collection('users').updateOne({ _id: u1Id }, { $set: { clan: shadowOpsId } });
    await db.collection('users').updateOne({ _id: u2Id }, { $set: { clan: neonWolvesId } });

    // 6. Insert Tournaments
    await db.collection('tournaments').insertMany([
      {
        title: 'CODM Squad Cup — Season 7',
        game: 'CODM',
        mode: '5v5 MP',
        entryFee: 200,
        prizePool: 4000,
        maxTeams: 32,
        teams: Array(24).fill({ paid: true, players: [] }),
        status: 'open',
        startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        host: u1Id,
        map: 'Nuketown',
        rules: 'Standard 5v5 Hardpoint. No hacks. Screenshot proof required.',
        featured: true,
        region: 'IN',
        tags: ['squad', '5v5', 'mp'],
        createdAt: new Date(),
        updatedAt: new Date(),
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
        host: u1Id,
        map: 'Isolated',
        rules: 'BR Solo. Top 10 advance. KD tiebreaker.',
        featured: false,
        region: 'IN',
        tags: ['solo', 'br', 'sniper'],
        createdAt: new Date(),
        updatedAt: new Date(),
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
        host: u2Id,
        map: 'Saloon',
        rules: 'Best of 3. No shotguns.',
        featured: false,
        region: 'IN',
        tags: ['1v1', 'gunfight'],
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ]);

    // 7. Insert Reports
    await db.collection('reports').insertMany([
      {
        reporter: u2Id,
        reported: u3Id,
        type: 'toxic',
        description: 'Extreme verbal abuse in public match chat lobby.',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ]);

    // 8. Insert Leaderboards
    const currentMonth = new Date().toISOString().slice(0, 7);
    await db.collection('leaderboards').insertMany([
      { user: u2Id, month: currentMonth, points: 19800, wins: 198, losses: 51, elo: 1980, createdAt: new Date(), updatedAt: new Date() },
      { user: u1Id, month: currentMonth, points: 14200, wins: 142, losses: 38, elo: 1420, createdAt: new Date(), updatedAt: new Date() },
      { user: u3Id, month: currentMonth, points: 500, wins: 12, losses: 22, elo: 1020, createdAt: new Date(), updatedAt: new Date() }
    ]);

    // 9. Insert Recruitment Posts
    await db.collection('recruitment_posts').insertMany([
      { user: u2Id, game: 'CODM', role: 'Sniper', rank: 'Legendary', kd: 5.1, availability: '20:00 - 23:00 IST', bio: 'Top ranked sniper looking for tier-1 scrims.', active: true, createdAt: new Date(), updatedAt: new Date() },
      { user: u1Id, game: 'Valorant', role: 'IGL', rank: 'Diamond', kd: 3.5, availability: '18:00 - 22:00 IST', bio: 'Strategic shot caller with tournament experience.', active: true, createdAt: new Date(), updatedAt: new Date() }
    ]);

    // 10. Insert Messages
    await db.collection('messages').insertMany([
      {
        sender: u2Id,
        recipient: u1Id,
        content: "Hey Varun! Are we playing in the tournament tomorrow?",
        channel: "dm",
        read: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        sender: u1Id,
        recipient: u2Id,
        content: "Yes, definitely. Make sure the squad is online by 7 PM.",
        channel: "dm",
        read: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ]);

    return NextResponse.json({ success: true, message: "MongoDB successfully seeded with string IDs!" });

  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message });
  }
}
