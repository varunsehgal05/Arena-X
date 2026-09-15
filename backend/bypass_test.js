const mongoose = require('mongoose');
require('dotenv').config();
const { kickTeam } = require('./controllers/tournamentController');
const Tournament = require('./models/Tournament');
const User = require('./models/User');

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to DB cleanly.");

    const owner = await User.findOne({ role: 'owner' });
    const testUser = await User.findOne({ username: 'arenax_test' });

    // Provision Tournament
    const t = await Tournament.create({
        title: 'Offline Security Test',
        game: 'BGMI', mode: 'squad', region: 'asia', startsAt: new Date(Date.now() + 864000), host: owner._id, status: 'open',
        teams: [{ players: [testUser._id] }]
    });

    console.log("Tournament Provisioned:", t._id);
    const targetTeam = t.teams[0]._id.toString();

    // MOCK REQUEST - Standard User
    const reqUser = { params: { id: t._id.toString(), teamId: targetTeam }, user: { id: testUser._id.toString(), role: 'user' } };
    const resUser = { status: (c) => ({ json: (d) => console.log(`[USER ATTEMPT] Code: ${c} - ${d.message}`) }) };
    await kickTeam(reqUser, resUser);

    // MOCK REQUEST - Owner User
    const reqOwner = { params: { id: t._id.toString(), teamId: targetTeam }, user: { id: owner._id.toString(), role: 'owner' } };
    const resOwner = { status: (c) => ({ json: (d) => console.log(`[OWNER ATTEMPT] Code: ${c} - ${d.message}`) }), json: (d) => console.log(`[OWNER ATTEMPT] SUCCESS - Code: 200 - ${d.message}`) };
    await kickTeam(reqOwner, resOwner);

    process.exit(0);
}
run();
