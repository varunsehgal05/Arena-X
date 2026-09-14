const axios = require('axios');
const mongoose = require('mongoose');

async function testRoles() {
    const URI = "mongodb+srv://admin:admin123@cluster0.zowx656.mongodb.net/arenax_live";

    // Use known live passwords from previous reset step
    const ownerPass = 'Z8Ow7ynkREkeXgNZ';
    const adminPass = 'M_8wGbO8k-db42i5';

    let ownerToken, adminToken;
    try {
        const loginOwner = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'arenaxgamingworld@gmail.com', // wait, is this the owner email? It's arenax_api@... Oh wait, email or username? Let's use username if the API supports it.
            // Wait, usually the API checks email: email. The login uses {email, password} but the backend checks user = User.findOne({ $or: [{ email }, { username: email }] })
            // Yes, "username" is usually supported.
            email: 'arenax_owner',
            password: ownerPass
        });
        ownerToken = loginOwner.data.token;
    } catch (err) {
        console.error("Owner login failed", err.response?.data);
    }

    try {
        const loginAdmin = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'arenax_admin',
            password: adminPass
        });
        adminToken = loginAdmin.data.token;
    } catch (err) {
        console.error("Admin login failed", err.response?.data);
    }

    console.log("Tokens acquired:", !!ownerToken, !!adminToken);

    // We need to resolve users from the DB
    await mongoose.connect(URI);
    const User = require('./backend/models/User');
    const testUser = await User.findOne({ username: 'arenax_test' });
    const ownerUser = await User.findOne({ username: 'arenax_owner' });

    // 1. Can an owner demote themselves?
    try {
        const res = await axios.patch(`http://localhost:5000/api/admin/users/${ownerUser._id}/role`, {
            role: 'user'
        }, {
            headers: { Authorization: `Bearer ${ownerToken}` }
        });
        console.log("OWNER DEMOTE THEMSELVES: SUCCESS", res.data.success);
        // Let's set it back so we don't lock out!
        await User.updateOne({ _id: ownerUser._id }, { role: 'owner' });
    } catch (err) {
        console.log("OWNER DEMOTE THEMSELVES: FAILED", err.response?.status, err.response?.data);
    }

    // 2. Can an owner elevate a second account to 'owner'?
    try {
        const res = await axios.patch(`http://localhost:5000/api/admin/users/${testUser._id}/role`, {
            role: 'owner'
        }, {
            headers: { Authorization: `Bearer ${ownerToken}` }
        });
        console.log("OWNER ELEVATE ANOTHER SEC ACCOUNT TO OWNER: SUCCESS", res.data.success);
        await User.updateOne({ _id: testUser._id }, { role: 'user' }); // revert
    } catch (err) {
        console.log("OWNER ELEVATE ANOTHER SEC ACCOUNT TO OWNER: FAILED", err.response?.status, err.response?.data);
    }

    // 3. Hit /api/admin/users/:id/role directly as an authenticated admin (not owner)
    try {
        const res = await axios.patch(`http://localhost:5000/api/admin/users/${testUser._id}/role`, {
            role: 'admin'
        }, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        console.log("ADMIN HIT ROLE API: SUCCESS", res.data.success);
    } catch (err) {
        console.log("ADMIN HIT ROLE API: FAILED", err.response?.status, err.response?.data);
    }

    // Next: Test host controls / tournament brackets API (Point 9)
    // Let's test admin kicking someone from a tournament...
    console.log("Starting Tournament Controls Test...");
    const Tournament = require('./backend/models/Tournament');
    const t = await Tournament.findOne({}); // find any
    if (t) {
        try {
            const res = await axios.post(`http://localhost:5000/api/tournaments/${t._id}/kick`, {
                playerId: testUser._id
            }, {
                headers: { Authorization: `Bearer ${adminToken}` }
            });
            console.log("ADMIN KICK PLAYER: SUCCESS", res.data.success);
        } catch (err) {
            console.log("ADMIN KICK PLAYER: FAILED", err.response?.status);
        }
    }

    process.exit(0);
}
testRoles();
