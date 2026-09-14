require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function syncPasswords() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to DB...");

        const newHash = await bcrypt.hash("Password@123", 10);

        // Find owner, admin, and test targets
        const targets = ["arenax_owner", "arenax_admin", "arenax_test", "testrobot", "varunsehgal2005@gmail.com", "varun.sehgal02@gmail.com"];

        const res = await User.updateMany(
            { $or: [{ username: { $in: targets } }, { email: { $in: targets } }] },
            { $set: { password: newHash } }
        );

        console.log(`Successfully reset passwords for ${res.modifiedCount} core accounts!`);

        // Just checking if we have any "sub admin" specifically
        const subAdmin = await User.findOne({ role: 'admin' });
        if (subAdmin) {
            console.log("Found Sub-Admin / Admin username:", subAdmin.username);
        }

    } catch (e) {
        console.error(e);
    } finally {
        process.exit();
    }
}
syncPasswords();
