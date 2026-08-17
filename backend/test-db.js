const mongoose = require('mongoose');

const uri = "mongodb://arenax_user:Mama2Sehgal05@ac-4zane8j-shard-00-00.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-01.zne7hfh.mongodb.net:27017,ac-4zane8j-shard-00-02.zne7hfh.mongodb.net:27017/arenax?ssl=true&replicaSet=atlas-4zane8j-shard-0&authSource=admin&retryWrites=true&w=majority";

mongoose.connect(uri)
  .then(() => {
    console.log("Connected to MongoDB successfully!");
    process.exit(0);
  })
  .catch(err => {
    console.error("Connection failed:", err);
    process.exit(1);
  });
