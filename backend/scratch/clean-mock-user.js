const mongoose = require('mongoose');

const mongoUri = "mongodb+srv://arenax_user:Mama2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X";

async function run() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(mongoUri);
    console.log("Connected successfully!");

    const schema = new mongoose.Schema({
      key: { type: String, required: true, unique: true },
      data: { type: mongoose.Schema.Types.Mixed, default: {} }
    }, { collection: 'prismamockdbs' });

    const PrismaMockDb = mongoose.models.PrismaMockDb || mongoose.model("PrismaMockDb", schema);

    const doc = await PrismaMockDb.findOne({ key: "arena_x_mock_db" });
    if (!doc) {
      console.log("No arena_x_mock_db document found in prismamockdbs collection.");
      await mongoose.disconnect();
      return;
    }

    const db = doc.data || {};
    const users = db.users || [];
    const wallets = db.wallets || [];
    const otps = db.otps || [];

    console.log("Current mock users:", users.map(u => ({ id: u.id, username: u.username, phone: u.phone, email: u.email })));

    const targetPhone = "9399361193";
    const targetUsername = "varunx";

    const filteredUsers = users.filter(u => u.phone !== targetPhone && u.username !== targetUsername);
    const deletedUserIds = users.filter(u => u.phone === targetPhone || u.username === targetUsername).map(u => u.id);

    console.log(`Deleted mock user IDs:`, deletedUserIds);

    const filteredWallets = wallets.filter(w => !deletedUserIds.includes(w.userId));
    const filteredOtps = otps.filter(o => o.target !== targetPhone);

    db.users = filteredUsers;
    db.wallets = filteredWallets;
    db.otps = filteredOtps;

    doc.data = db;
    doc.markModified('data');
    await doc.save();

    console.log("Updated mock database successfully saved to MongoDB!");
    console.log("Remaining users:", filteredUsers.map(u => ({ username: u.username, phone: u.phone })));

    // Let's also check if there is an entry in the main 'users' collection used by the Express API
    const UserSchema = new mongoose.Schema({
      username: String,
      phone: String,
      email: String
    }, { collection: 'users' });
    
    const User = mongoose.models.User || mongoose.model("User", UserSchema);
    const existingMainUser = await User.findOne({ $or: [{ phone: targetPhone }, { username: targetUsername }] });
    if (existingMainUser) {
      console.log("Found user in main 'users' collection:", existingMainUser);
      await User.deleteOne({ _id: existingMainUser._id });
      console.log("Deleted user from main 'users' collection as well!");
    } else {
      console.log("No matching user found in main 'users' collection.");
    }

  } catch (err) {
    console.error("Error running script:", err);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

run();
