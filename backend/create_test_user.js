require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function run() {
    try {
        const mongoUri = process.env.MONGO_URI;
        await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
        console.log('Connected to DB');

        const email = 'razorpay-kyc@arenax.gg';

        // access the 'users' collection directly to avoid model issues
        const db = mongoose.connection.collection('users');

        // remove existing if any
        await db.deleteOne({ email });

        const hashedPassword = await bcrypt.hash('RazorpayTest2026!', 12);

        const testUser = {
            username: 'razorpaykyc',
            email: email,
            password: hashedPassword,
            verified: true,
            role: 'user',
            stats: { wins: 0, matchesPlayed: 0, mmr: 1000 },
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await db.insertOne(testUser);
        console.log('Successfully inserted test user!');

    } catch (err) {
        console.error('Error:', err);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

run();
