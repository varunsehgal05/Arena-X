const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const mongoose = require('mongoose');

// Define SupportTicket Schema if not in models/index.js
let SupportTicket;
try {
  SupportTicket = mongoose.model('SupportTicket');
} catch (e) {
  const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    contact: String,
    subject: String,
    message: String,
    status: { type: String, default: 'open' },
    createdAt: { type: Date, default: Date.now }
  });
  SupportTicket = mongoose.model('SupportTicket', schema);
}

// POST /api/support
router.post('/', async (req, res) => {
  try {
    const { name, contact, subject, message } = req.body;
    
    let userId = null;
    if (req.user) {
      userId = req.user.id || req.user._id;
    }

    const ticket = await SupportTicket.create({
      user: userId,
      name,
      contact,
      subject,
      message
    });

    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/support
router.get('/', async (req, res) => {
  res.json({
    success: true,
    faqs: [
      { q: "How do I register for a tournament?", a: "Navigate to Tournaments, select an open event, and click Register." },
      { q: "How are leaderboard points calculated?", a: "Points are awarded based on tournament placement, wins, and active play." }
    ],
    status: "Support services online"
  });
});

module.exports = router;
