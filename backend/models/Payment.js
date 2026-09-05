// models/Payment.js
// A real record for each payment attempt, so "paid" is something a webhook
// confirms server-side after the fact — never a flag the client sets on its own.

const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
        tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
        type: { type: String, enum: ['deposit', 'withdrawal', 'entry_fee', 'payout'], required: true },
        amount: { type: Number, required: true, min: 1 },

        // Razorpay Integration Fields (Automated)
        razorpayOrderId: { type: String, trim: true, default: null }, // For deposits/entry fees
        razorpayPaymentId: { type: String, trim: true, default: null },
        razorpayTransferId: { type: String, trim: true, default: null }, // For Route escrow transfers
        razorpayPayoutId: { type: String, trim: true, default: null }, // For RazorpayX withdrawals

        // Legacy Manual Fields (Kept for fallback/existing ops)
        utr: { type: String, trim: true, default: null },
        screenshotUrl: { type: String, default: null },
        upiId: { type: String, default: null },
        status: {
            type: String,
            enum: ['created', 'paid', 'failed', 'refunded'],
            default: 'created',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
