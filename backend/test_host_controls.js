const { kickTeam, banPlayer, swapTeams } = require('./controllers/tournamentController');

const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.data = data; };
    return res;
};

// Mock Models
const t = {
    _id: "t123",
    title: 'Test Tournament RBAC',
    host: { toString: () => "host123" },
    status: 'open',
    game: 'codm',
    teams: [
        { _id: "team1", players: ["p1"] },
        { _id: "team2", players: ["p2"] }
    ],
    bannedUsers: [],
    save: async () => true
};

const TournamentModel = {
    findById: async (id) => id === "t123" ? t : null,
    findByIdAndDelete: async () => true
};

// Override the required Tournament model in controllers
const controller = require('./controllers/tournamentController');
// Hard monkey-patch since it requires it internally
const mongoose = require('mongoose');
mongoose.model = (name, schema) => { };
mongoose.models = { Tournament: TournamentModel };

// Hack to intercept require inside the controller
// Actually the controller imported Tournament at the top:
// const Tournament = require('../models/Tournament');
// We need to patch the imported module... But JS module cache lets us mutate the exported model!
const actualTournament = require('./models/Tournament');
actualTournament.findById = TournamentModel.findById;

async function run() {
    let passed = 0;
    let failed = 0;
    const assert = (name, actualStatus, expectedStatus) => {
        if (actualStatus === expectedStatus) {
            console.log(`[PASS] ${name} - Status: ${actualStatus}`);
            passed++;
        } else {
            console.log(`[FAIL] ${name} - Expected: ${expectedStatus}, Got: ${actualStatus}`);
            failed++;
        }
    }

    // Reset teams array before tests
    t.teams = [
        { _id: "team1", players: ["p1"] },
        { _id: "team2", players: ["p2"] }
    ];

    console.log("\n--- TEST: EXPLOITER TRYING TO KICK TEAM ---");
    let req = { params: { id: "t123", teamId: "team1" }, user: { id: "exploiter123", role: 'user' } };
    let res = mockRes();
    await kickTeam(req, res);
    assert("Exploiter kicking team", res.statusCode || 200, 403);
    console.log("   Message:", res.data.message);

    console.log("\n--- TEST: HOST TRYING TO KICK TEAM ---");
    req = { params: { id: "t123", teamId: "team1" }, user: { id: "host123", role: 'user' } };
    res = mockRes();
    await kickTeam(req, res);
    assert("Host kicking team", res.statusCode || 200, 200);
    console.log("   Message:", res.data.message);

    console.log("\n--- TEST: EXPLOITER TRYING TO BAN PLAYER ---");
    req = { params: { id: "t123", userId: "player1" }, user: { id: "exploiter123", role: 'user' } };
    res = mockRes();
    await banPlayer(req, res);
    assert("Exploiter banning player", res.statusCode || 200, 403);
    console.log("   Message:", res.data.message);

    console.log("\n--- TEST: ADMIN TRYING TO BAN PLAYER ---");
    req = { params: { id: "t123", userId: "player2" }, user: { id: "admin123", role: 'admin' } };
    res = mockRes();
    await banPlayer(req, res);
    assert("Admin banning player", res.statusCode || 200, 200);
    console.log("   Message:", res.data.message);

    console.log("\n--- TEST: ADMIN TRYING TO SWAP TEAMS ---");
    // Ensure at least 2 teams for swap
    t.teams = [
        { _id: "team1", players: ["p1"] },
        { _id: "team2", players: ["p2"] }
    ];
    req = { params: { id: "t123" }, body: { index1: 0, index2: 1 }, user: { id: "admin123", role: 'admin' } };
    res = mockRes();
    await swapTeams(req, res);
    assert("Admin swapping teams", res.statusCode || 200, 200);
    console.log("   Message:", res.data.message);

    console.log(`\nResults: ${passed} Passed, ${failed} Failed`);
}
run();
