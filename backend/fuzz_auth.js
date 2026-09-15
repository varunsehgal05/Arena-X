const API_BASE = 'https://arena-x-backend.onrender.com/api/v1';

async function fetchAPI(endpoint, method, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(API_BASE + endpoint, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    let data;
    try {
        data = await res.json();
    } catch (e) {
        data = {};
    }
    return { status: res.status, data };
}

async function run() {
    console.log("== 1. Verifying Credentials ==");
    const creds = [
        { u: 'arenax_owner', p: 'CLOB4qjZebcKh4g2' },
        { u: 'arenax_admin', p: 'TzzAOH6bntCYOr7-' },
        { u: 'arenax_subadmin', p: 'Huthh3_BsjWQ8mrA' },
        { u: 'arenax_test', p: 'Q42UK45nRTGfykmw' }
    ];

    const tokens = {};
    for (const c of creds) {
        const res = await fetchAPI('/auth/login', 'POST', { username: c.u, password: c.p });
        if (res.status === 200 && res.data.success) {
            console.log(`[PASS] Logged into ${c.u}`);
            tokens[c.u] = res.data.token;
        } else {
            console.log(`[FAIL] Log into ${c.u} failed! ${JSON.stringify(res.data)}`);
            return;
        }
    }

    console.log("\n== 2. Tournament Auth Simulation ==");
    let tRes = await fetchAPI('/tournaments', 'POST', {
        title: 'Security Audit Tournament',
        game: 'BGMI', mode: 'squad', region: 'asia', startsAt: new Date(Date.now() + 86400000), prizePool: 1000, entryFee: 0, maxTeams: 10
    }, tokens['arenax_admin']);

    const tId = tRes.data?.data?._id;
    if (!tId) {
        console.log("[FAIL] Tournament not created:", tRes.data);
        return;
    }
    console.log(`[OK] Admin created tournament: ${tId}`);

    const mongoose = require('mongoose');
    require('dotenv').config();
    await mongoose.connect(process.env.MONGO_URI);
    const Tournament = require('../models/Tournament');
    const User = require('../models/User');
    const testUser = await User.findOne({ username: 'arenax_test' });
    const tournament = await Tournament.findById(tId);
    tournament.teams.push({ players: [testUser._id] });
    await tournament.save();
    const targetTeamId = tournament.teams[0]._id.toString();
    console.log(`[OK] Test user injected into bracket. TeamId: ${targetTeamId}`);

    const badReq = await fetchAPI(`/tournaments/${tId}/kick/${targetTeamId}`, 'POST', null, tokens['arenax_test']);
    if (badReq.status === 403) console.log(`[PASS] Test User was DENIED when trying to kick a team (Status 403: ${badReq.data.message})`);
    else console.log(`[FAIL] Test User got status ${badReq.status} response: ${JSON.stringify(badReq.data)}`);

    const goodReq = await fetchAPI(`/tournaments/${tId}/kick/${targetTeamId}`, 'POST', null, tokens['arenax_admin']);
    if (goodReq.status === 200) console.log(`[PASS] Admin was PERMITTED to kick the team (Status 200)`);
    else console.log(`[FAIL] Admin got status ${goodReq.status} response: ${JSON.stringify(goodReq.data)}`);

    process.exit(0);
}
run();
