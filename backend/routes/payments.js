const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyToken } = require('../middleware/auth');

// Create a new Razorpay Order (Deposit, Entry Fee, etc.)
router.post('/create-order', verifyToken, paymentController.createOrder);

// Verify a payment locally from the frontend payload
router.post('/verify', verifyToken, paymentController.verifyPayment);

// Razorpay webhook endpoint (Escrow, route processing)
// Important: Webhook needs the raw body for signature verification if body-parser alters it, 
// express.json() is utilized in server.js so ensure signature handling accounts for it.
router.post('/webhook', paymentController.razorpayWebhook);

module.exports = router;
