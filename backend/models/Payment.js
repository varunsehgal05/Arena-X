// models/Payment.js
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        type: { type: String, enum: ['deposit', 'withdrawal'], required: true },
        amount: { type: Number, required: true, min: 1 },
        currency: { type: String, default: 'INR' },
        referenceCode: { type: String, required: true, unique: true }, // ARENA-DEP-XXXXXX for exact tracking

        // For Deposits (User pays us)
        utr: { type: String, trim: true }, // UPI transaction ref the user typed in
        screenshotUrl: { type: String }, // proof of payment, uploaded to Cloudinary

        // For Withdrawals (We pay user)
        upiId: { type: String, default: null }, // user's own UPI ID - required for withdrawals
        payoutUtr: { type: String, trim: true, default: null }, // Admin enters this after manual completion

        status: {
            type: String,
            enum: ['pending', 'processing', 'approved', 'completed', 'rejected'],
            default: 'pending',
        },

        // Admin Verification Flow
        userNote: { type: String, default: null },
        adminNote: { type: String, default: null },
        rejectionReason: { type: String, default: null },
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        reviewedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null },
    },
    { timestamps: true }
);

// Powers the admin queue: oldest pending requests first
paymentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
