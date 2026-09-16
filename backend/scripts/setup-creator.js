require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

(async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to DB.");

        await User.updateMany(
            { role: { $in: ['owner', 'admin', 'sub_admin', 'sub-admin', 'creator'] } },
            { $set: { warnings: 0, isMuted: false, muteExpiresAt: null, lockUntil: null } }
        );
        console.log("Strikes eradicated for exempt accounts.");

        const hashed = await bcrypt.hash('creator123', 10);
        await User.findOneAndUpdate(
            { email: 'creator@arenax.gg' },
            {
                username: '@arenax_creator',
                email: 'creator@arenax.gg',
                password: hashed,
                role: 'creator',
                verified: true,
                isInternalAccount: true
            },
            { upsert: true }
        );
        console.log("Creator account minted.");
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
