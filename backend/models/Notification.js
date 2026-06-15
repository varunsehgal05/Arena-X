const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: {
    type: String,
    enum: ['tournament', 'clan', 'scrim', 'reward', 'follow', 'system', 'report'],
    default: 'system',
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  read: { type: Boolean, default: false },
  link: { type: String, default: '' },  // optional deep link e.g. /tournaments/t1
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

// Auto-delete notifications older than 30 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('Notification', NotificationSchema);
