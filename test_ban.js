require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./backend/models/User');

async function runTest() {
    console.log('Connecting to DB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected.');

    const user = await User.findOne({ username: 'arenax_test' });
    if (!user) throw new Error("Test user not found");

    console.log('Phase 1: Banning arenax_test');
    user.banned = true;
    user.banReason = "E2E Ban Verification Protocol";
    await user.save();

    console.log('Phase 2: Logging in (expect rejection)');
    const res1 = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'arenax_test', password: '8413e5fc6bc3' })
    });
    const json1 = await res1.json();
    console.log('Login 1 response:', json1);
    if (json1.success !== false) console.log('WARNING: Ban login block failed');

    console.log('Phase 3: Unbanning arenax_test');
    user.banned = false;
    user.banReason = '';
    await user.save();

    console.log('Phase 4: Logging in (expect success)');
    const res2 = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'arenax_test', password: '8413e5fc6bc3' })
    });
    const json2 = await res2.json();
    console.log('Login 2 success?', json2.success);

    process.exit(0);
}

// Delay to allow local server to boot up
setTimeout(runTest, 2000);
