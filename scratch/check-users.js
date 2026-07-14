const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
const mongoose = require('mongoose');

const run = async () => {
  const uri = "mongodb+srv://arenax_user:Mama2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X";
  console.log("Connecting to Atlas...");
  await mongoose.connect(uri);
  console.log("Connected.");
  
  const User = mongoose.model('User', new mongoose.Schema({ _id: mongoose.Schema.Types.Mixed }, { strict: false }));
  const users = await User.find({});
  console.log("Total users in DB:", users.length);
  for (const u of users) {
    const rawDoc = u.toObject();
    const idValue = rawDoc._id;
    console.log(`- _id:`, idValue, `| Constructor:`, idValue ? idValue.constructor.name : 'null', `| Type:`, typeof idValue, `| Username:`, rawDoc.username);
  }
  
  await mongoose.disconnect();
};

run().catch(console.error);
