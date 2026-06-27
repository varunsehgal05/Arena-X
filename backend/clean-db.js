const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const mongoose = require('mongoose');
const User = require('./models/User');
const Clan = require('./models/Clan');
const Tournament = require('./models/Tournament');
const Community = require('./models/Community');
const GroupChat = require('./models/GroupChat');
const {
  WalletTransaction,
  Scrim,
  Report,
  Leaderboard,
  Message,
  RecruitmentPost,
  PaymentRequest,
  VideoPost,
  CommentaryBooking
} = require('./models/index');

const cleanDb = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error('❌ Error: No MONGO_URI defined in environment variables.');
      process.exit(1);
    }

    console.log('🔄 Connecting to MongoDB to clean database...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected.');

    console.log('🗑️ Emptying collections...');
    await User.deleteMany({});
    console.log(' - Users deleted');
    
    await Clan.deleteMany({});
    console.log(' - Clans deleted');
    
    await Tournament.deleteMany({});
    console.log(' - Tournaments deleted');
    
    await Community.deleteMany({});
    console.log(' - Communities deleted');
    
    await GroupChat.deleteMany({});
    console.log(' - GroupChats deleted');
    
    await WalletTransaction.deleteMany({});
    console.log(' - WalletTransactions deleted');
    
    await Scrim.deleteMany({});
    console.log(' - Scrims deleted');
    
    await Report.deleteMany({});
    console.log(' - Reports deleted');
    
    await Leaderboard.deleteMany({});
    console.log(' - Leaderboard entries deleted');
    
    await Message.deleteMany({});
    console.log(' - Messages deleted');
    
    await RecruitmentPost.deleteMany({});
    console.log(' - RecruitmentPosts deleted');
    
    await PaymentRequest.deleteMany({});
    console.log(' - PaymentRequests deleted');
    
    await VideoPost.deleteMany({});
    console.log(' - VideoPosts deleted');
    
    await CommentaryBooking.deleteMany({});
    console.log(' - CommentaryBookings deleted');

    console.log('🎉 Real MongoDB database cleaned successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database cleaning failed:', err);
    process.exit(1);
  }
};

cleanDb();
