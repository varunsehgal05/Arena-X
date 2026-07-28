const mongoose = require('mongoose');

const CommunitySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, default: '' },
  category: {
    type: String,
    enum: ['Playstyle', 'Recruitment', 'Competitive', 'Feedback', 'Creators', 'General'],
    default: 'General',
  },
  icon: { type: String, default: '💬' },
  color: { type: String, default: 'var(--purple-glow)' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  banned: { type: Boolean, default: false },
}, { timestamps: true });

CommunitySchema.virtual('memberCount').get(function () {
  return this.members ? this.members.length : 0;
});

CommunitySchema.set('toJSON', { virtuals: true });

const CommunityPostSchema = new mongoose.Schema({
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: false, default: '' },
  videoUrl: { type: String, default: '' },
  caption: { type: String, default: '' },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  winVotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lossVotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  replies: { type: Number, default: 0 },
}, { timestamps: true });

CommunityPostSchema.virtual('likeCount').get(function () {
  return this.likes ? this.likes.length : 0;
});

CommunityPostSchema.virtual('winCount').get(function () {
  return this.winVotes ? this.winVotes.length : 0;
});

CommunityPostSchema.virtual('lossCount').get(function () {
  return this.lossVotes ? this.lossVotes.length : 0;
});

CommunityPostSchema.set('toJSON', { virtuals: true });

const Community = mongoose.model('Community', CommunitySchema);
const CommunityPost = mongoose.model('CommunityPost', CommunityPostSchema);

module.exports = { Community, CommunityPost };
