const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const MONGO_URI = 'mongodb://arenaxgamingworld_db_user:FyEvFDUYjcg2Zrjw@ac-qaryw2d-shard-00-00.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-01.t7onakv.mongodb.net:27017,ac-qaryw2d-shard-00-02.t7onakv.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-l2j2ho-shard-0&authSource=admin&retryWrites=true&w=majority&appName=arenax' || process.env.MONGO_URI;

async function runDiagnosis() {
    console.log("=== MongoDB Diagnostic Script ===");
    if (!MONGO_URI) {
        console.error("BLOCKED: MONGO_URI is missing in .env");
        return;
    }

    try {
        console.log("Attempting to connect to MongoDB...");
        await mongoose.connect(MONGO_URI);
        const db = mongoose.connection.db;

        console.log("MongoDB connected: YES");
        console.log("Host:", mongoose.connection.host);
        console.log("Database name:", mongoose.connection.name);

        console.log("\n--- Collections found ---");
        const collections = await db.listCollections().toArray();
        const colNames = collections.map(c => c.name);
        console.log(colNames.join(', '));

        console.log("\n--- Document Counts & Selected Indexes ---");
        for (const name of colNames) {
            const count = await db.collection(name).countDocuments();
            console.log(`- ${name}: ${count} documents`);

            if (['users', 'tournaments', 'messages', 'conversations', 'transactions'].includes(name)) {
                console.log(`  Indexes for ${name}:`);
                const indexes = await db.collection(name).indexes();
                indexes.forEach(idx => {
                    console.log(`    * ${idx.name} (Keys: ${JSON.stringify(idx.key)})${idx.sparse ? ' sparse' : ''}${idx.unique ? ' unique' : ''}`);
                });
            }
        }
    } catch (e) {
        console.error("MongoDB connection failed:", e.message);
    } finally {
        await mongoose.connection.close();
        console.log("\nDiagnoses complete.");
    }
}

runDiagnosis();
