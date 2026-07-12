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

// Fallback message field to body for backward compatibility
NotificationSchema.pre('validate', function(next) {
  if (this.message && !this.body) {
    this.body = this.message;
  }
  next();
});

// Real-time notification trigger via Pusher
NotificationSchema.post('save', async function(doc) {
  try {
    const pusher = require('../utils/pusher');
    await pusher.trigger(`private-user-${doc.user.toString()}`, 'notification', doc);
  } catch (err) {
    console.error('Failed to trigger Pusher notification event:', err);
  }
});

// Auto-delete notifications older than 30 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
// Compound index for querying unread notifications per user
NotificationSchema.index({ user: 1, read: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);
