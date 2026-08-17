const Pusher = require('pusher');

let pusher;

if (
  process.env.PUSHER_APP_ID &&
  process.env.NEXT_PUBLIC_PUSHER_KEY &&
  process.env.PUSHER_SECRET
) {
  pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'ap2',
    useTLS: true,
  });
} else {
  console.warn('Pusher environment variables are missing. Real-time updates will be simulated/logged.');
}

module.exports = {
  trigger: async (channel, event, data) => {
    if (pusher && process.env.NODE_ENV !== 'test') {
      try {
        await pusher.trigger(channel, event, data);
      } catch (err) {
        console.error(`Pusher trigger failed on channel ${channel}, event ${event}:`, err);
      }
    } else {
      console.log(`[Pusher Mock] Channel: ${channel}, Event: ${event}, Data:`, data);
    }
  },
  invalidateDM: async () => {},
  invalidateClan: async () => {},
  invalidateGlobal: async () => {},
  pusher
};
