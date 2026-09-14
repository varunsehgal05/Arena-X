require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Tournament = require('./models/Tournament');
const Report = require('./models/Report');
const Clan = require('./models/Clan');

async function auditDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ LIVE MONGODB CONNECTED");
        console.log(`Database Name: ${mongoose.connection.db.databaseName}`);

        console.log("---- COLLECTIONS ----");
        console.log("Users:", await User.countDocuments());
        console.log("Tournaments:", await Tournament.countDocuments());
        console.log("Reports:", await Report.countDocuments());
        console.log("Clans:", await Clan.countDocuments());

        // Check if the mock-db is still active somewhere in memory or if it's purely Mongoose
        const t = await User.findOne({ username: 'arenax_owner' });
        console.log(`Owner Account Found in Live DB: ${!!t}`);

        // Sample a report to see if reported user ID is populated correctly
        const r = await Report.findOne({}).populate('reported');
        if (r) {
            console.log(`Report Sample type: ${r.type}, Reported username: ${r.reported ? r.reported.username : 'NULL/UNKNOWN'}`);
        } else {
            console.log("No reports in DB.");
        }

    } catch (err) {
        console.error("❌ MONGODB CONNECTION ERROR:", err.message);
    } finally {
        process.exit();
    }
}

auditDB();
