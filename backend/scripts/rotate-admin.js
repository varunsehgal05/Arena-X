require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const dns = require('dns');

// Override local DNS block
dns.setServers(['8.8.8.8', '8.8.4.4']);

const generatePassword = () => crypto.randomBytes(6).toString('hex');

async function rotatePasswords() {
    try {
        console.log('🔄 Connecting to MongoDB to rotate passwords...');
        await mongoose.connect(process.env.MONGO_URI);

        // Grab all admins, sub admins, and owner
        const User = require('../models/User');
        const admins = await User.find({ role: { $in: ['admin', 'sub_admin', 'owner'] } });

        console.log(`✅ Found ${admins.length} elevated accounts. Rotating...`);

        const results = [];

        for (const admin of admins) {
            if (admin.username === 'arenax_owner') {
                const pass = 'master_arena_x_123!';
                admin.password = pass; // .pre('save') handles hash
                await admin.save();
                results.push(`Owner (${admin.username}): ${pass}`);
            } else {
                const pass = generatePassword();
                admin.password = pass; // .pre('save') handles hash
                await admin.save();
                results.push(`${admin.role} (${admin.username}): ${pass}`);
            }
        }

        console.log('\n🔐 ADMIN PASSWORD ROTATION COMPLETE 🔐\n');
        console.log(results.join('\n'));
        console.log('\nStore these securely. They will not be shown again.');

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

rotatePasswords();
