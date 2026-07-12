const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// POST /api/pusher/auth — Authorize private channel subscriptions
router.post('/auth', protect, (req, res) => {
  const { socket_id, channel_name } = req.body;

  if (!socket_id || !channel_name) {
    return res.status(400).json({ success: false, message: 'Missing socket_id or channel_name' });
  }

  // Only allow users to subscribe to their own private channel
  const expectedChannel = `private-user-${req.user._id || req.user.id}`;
  if (channel_name !== expectedChannel) {
    return res.status(403).json({ success: false, message: 'Unauthorized channel subscription' });
  }

  const { pusher } = require('../utils/pusher');
  if (!pusher) {
    // Mock auth response for testing/development
    return res.json({ auth: `mock:${socket_id}:${channel_name}` });
  }

  const auth = pusher.authorizeChannel(socket_id, channel_name);
  res.json(auth);
});

module.exports = router;
