const Razorpay = require('razorpay');

// Ensure these keys are defined in your backend/.env
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_dummy_key',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret',
});

module.exports = razorpay;
