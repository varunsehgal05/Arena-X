import mongoose from "mongoose";
import dotenv from "dotenv";
import Clan from "./backend/models/Clan.js";
import User from "./backend/models/User.js";

dotenv.config({ path: "./backend/.env" });

async function testLineup() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  // Get first clan
  const clan = await Clan.findOne();
  if (!clan) {
    console.log("No clan found");
    process.exit(0);
  }

  console.log("Found clan:", clan.name);

  // Add lineup
  clan.lineups = clan.lineups || [];
  clan.lineups.push({
    name: "Test Lineup from Script",
    players: clan.members.slice(0, 4)
  });

  await clan.save();
  console.log("Lineup created successfully!");
  
  process.exit(0);
}

testLineup().catch(console.error);
