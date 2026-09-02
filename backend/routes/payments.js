const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// Razorpay webhook endpoint
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.razorpayWebhook);

module.exports = router;
