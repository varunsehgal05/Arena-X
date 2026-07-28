const mongoose = require('mongoose');
const uri = 'mongodb+srv://arenax_user:Mama2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X';
mongoose.connect(uri).then(async () => {
  const db = mongoose.connection.db;
  const result = await db.collection('users').updateOne(
    { email: 'varunsehgal2005@gmail.com' },
    { $set: { loginAttempts: 0 }, $unset: { lockUntil: 1 } }
  );
  console.log('Unlocked user. Modified:', result.modifiedCount);
  process.exit(0);
}).catch(console.error);
