// models/Payment.js
// A real record for each payment attempt, so "paid" is something a webhook
// confirms server-side after the fact — never a flag the client sets on its own.

const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
        tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
        amount: { type: Number, required: true },
        currency: { type: String, default: 'INR' },
        provider: { type: String, enum: ['razorpay', 'stripe'], default: 'razorpay' },
        providerOrderId: { type: String, required: true, unique: true },
        providerPaymentId: { type: String, default: null },
        status: {
            type: String,
            enum: ['created', 'paid', 'failed', 'refunded'],
            default: 'created',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
