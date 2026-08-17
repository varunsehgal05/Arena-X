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

module.exports = router;
