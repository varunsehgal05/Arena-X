require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");
    
    // Update the email
    const res = await User.updateOne(
      { email: "varun.sehgal03@gmail.com" },
      { $set: { email: "varun.sehgal02@gmail.com", status: "online" } }
    );
    console.log("Update result:", res);
    
    // Check if the user exists under 02
    const user = await User.findOne({ email: "varun.sehgal02@gmail.com" });
    console.log("User details:", user);
    
    process.exit(0);
  } catch (err) {
    console.error("Error updating:", err);
    process.exit(1);
  }
};

run();
