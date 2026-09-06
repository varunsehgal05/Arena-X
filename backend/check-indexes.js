const { MongoClient } = require('mongodb');
const uri = "mongodb+srv://arenaxgamingworld_db_user:FyEvFDUYjcg2Zrjw@arenax.t7onakv.mongodb.net/arenax?retryWrites=true&w=majority&appName=arenax";

async function run() {
    const client = new MongoClient(uri);
    try {
        await client.connect();
        const db = client.db("test"); // Mongoose default or arenax? Let's check both or use the DB from URI. Actually the URI says /arenax and /test. Mongoose uses the default DB from connection string. Mongoose appends "test" if not specified, but the URI says /arenax.
        const db_arenax = client.db("arenax");
        const indexes = await db_arenax.collection("users").indexes();
        console.log("Indexes in arenax db users collection:");
        console.log(JSON.stringify(indexes, null, 2));
    } catch (e) {
        console.log(e);
    } finally {
        await client.close();
    }
}
run();
