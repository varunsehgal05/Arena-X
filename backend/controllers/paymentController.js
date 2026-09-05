const crypto = require('crypto');
const Payment = require('../models/Payment');
const { WalletTransaction } = require('../models/index');
const User = require('../models/User');
const cloudinary = require('../utils/cloudinary');

const generateReference = (prefix) => {
    return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

/**
 * USER: Submits a manual deposit request after paying via UPI QR
 */
exports.submitDeposit = async (req, res) => {
    try {
        const { amount, utr, screenshotUrl } = req.body;

        if (!amount || amount < 10) return res.status(400).json({ success: false, message: 'Invalid amount.' });
        if (!utr || !screenshotUrl) return res.status(400).json({ success: false, message: 'UTR and screenshot are required.' });

        const referenceCode = generateReference('ARENA-DEP');

        const payment = new Payment({
            user: req.user.id,
            type: 'deposit',
            amount: amount,
            referenceCode,
            utr,
            screenshotUrl,
            status: 'pending'
        });

        await payment.save();

        res.status(201).json({ success: true, payment, message: 'Deposit request submitted for verification.' });
    } catch (err) {
        console.error('Submit Deposit Error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * USER: Submits a withdrawal request, reserving/debiting wallet balance explicitly
 */
exports.submitWithdrawal = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { amount, upiId } = req.body;

        if (!amount || amount < 100) throw new Error('Minimum withdrawal is Rs 100');
        if (!upiId) throw new Error('UPI ID is required');

        // Atomically check and deduct
        const user = await User.findOneAndUpdate(
            { _id: req.user.id, walletBalance: { $gte: amount } },
            { $inc: { walletBalance: -amount } },
            { new: true, session }
        );

        if (!user) throw new Error('Insufficient wallet balance');

        const referenceCode = generateReference('ARENA-WD');

        const payment = new Payment({
            user: req.user.id,
            type: 'withdrawal',
            amount,
            referenceCode,
            upiId,
            status: 'pending'
        });

        await payment.save({ session });

        // Create internal Ledger for the reserved/debited withdrawal
        const transaction = new WalletTransaction({
            user: user._id,
            type: 'debit',
            amount,
            reference: referenceCode,
            description: 'Withdrawal requested (Pending)',
            balanceBefore: user.walletBalance + amount,
            balanceAfter: user.walletBalance,
            status: 'completed'
        });

        await transaction.save({ session });

        await session.commitTransaction();
        session.endSession();

        res.status(201).json({ success: true, payment, message: 'Withdrawal request submitted.' });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error('Submit Withdrawal Error:', err);
        res.status(400).json({ success: false, message: err.message });
    }
};

/**
 * ADMIN: Approves a deposit. Enforces idempotency to prevent double-credits.
 */
exports.adminApproveDeposit = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { paymentId, adminNote } = req.body;

        // Idempotency Lock: We only find it if it is strictly 'pending'
        const payment = await Payment.findOneAndUpdate(
            { _id: paymentId, type: 'deposit', status: 'pending' },
            {
                $set: {
                    status: 'approved',
                    reviewedBy: req.user.id,
                    reviewedAt: new Date(),
                    adminNote
                }
            },
            { new: true, session }
        );

        if (!payment) {
            throw new Error('Payment not found, or has already been processed.');
        }

        const user = await User.findById(payment.user).session(session);
        const oldBalance = user.walletBalance || 0;
        const newBalance = oldBalance + payment.amount;

        user.walletBalance = newBalance;
        await user.save({ session });

        // Ledger Entry
        const transaction = new WalletTransaction({
            user: user._id,
            type: 'credit',
            amount: payment.amount,
            reference: payment.referenceCode,
            description: 'Deposit Approved',
            balanceBefore: oldBalance,
            balanceAfter: newBalance,
            status: 'completed'
        });

        await transaction.save({ session });

        await session.commitTransaction();
        session.endSession();

        res.status(200).json({ success: true, message: 'Deposit approved and wallet credited exactly once.' });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        res.status(400).json({ success: false, message: err.message });
    }
};

/**
 * ADMIN: Rejects a deposit. No wallet credit is issued.
 */
exports.adminRejectDeposit = async (req, res) => {
    try {
        const { paymentId, rejectionReason } = req.body;

        const payment = await Payment.findOneAndUpdate(
            { _id: paymentId, type: 'deposit', status: 'pending' },
            {
                $set: {
                    status: 'rejected',
                    rejectionReason: rejectionReason || 'Failed verification',
                    reviewedBy: req.user.id,
                    reviewedAt: new Date()
                }
            },
            { new: true }
        );

        if (!payment) return res.status(400).json({ success: false, message: 'Deposit already processed or not found' });

        res.status(200).json({ success: true, message: 'Deposit rejected safely.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * ADMIN: Approves (Completes) a Withdrawal after manually transferring UPI funds
 */
exports.adminApproveWithdrawal = async (req, res) => {
    try {
        const { paymentId, payoutUtr, adminNote } = req.body;
        if (!payoutUtr) return res.status(400).json({ success: false, message: 'You must supply the real Transfer UTR to mark completed.' });

        const payment = await Payment.findOneAndUpdate(
            { _id: paymentId, type: 'withdrawal', status: 'pending' },
            {
                $set: {
                    status: 'completed',
                    payoutUtr,
                    adminNote,
                    reviewedBy: req.user.id,
                    reviewedAt: new Date(),
                    completedAt: new Date()
                }
            },
            { new: true }
        );

        if (!payment) return res.status(400).json({ success: false, message: 'Withdrawal already processed or not found' });

        res.status(200).json({ success: true, message: 'Withdrawal officially completed.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * ADMIN: Rejects a Withdrawal, Refund reserved funds to the wallet
 */
exports.adminRejectWithdrawal = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { paymentId, rejectionReason } = req.body;

        const payment = await Payment.findOneAndUpdate(
            { _id: paymentId, type: 'withdrawal', status: 'pending' },
            {
                $set: {
                    status: 'rejected',
                    rejectionReason: rejectionReason || 'Rejected by Admin',
                    reviewedBy: req.user.id,
                    reviewedAt: new Date()
                }
            },
            { new: true, session }
        );

        if (!payment) throw new Error('Withdrawal already processed');

        // Refund the reserved money safely
        const user = await User.findById(payment.user).session(session);
        const oldBalance = user.walletBalance;
        const newBalance = oldBalance + payment.amount;

        user.walletBalance = newBalance;
        await user.save({ session });

        const transaction = new WalletTransaction({
            user: user._id,
            type: 'credit',
            amount: payment.amount,
            reference: payment.referenceCode + '-REFUND',
            description: 'Withdrawal Rejected - Funds Refunded',
            balanceBefore: oldBalance,
            balanceAfter: newBalance,
            status: 'completed'
        });

        await transaction.save({ session });

        await session.commitTransaction();
        session.endSession();

        res.status(200).json({ success: true, message: 'Withdrawal rejected and funds refunded safely to user.' });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getUserPayments = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, payments });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getAdminQueue = async (req, res) => {
    try {
        const pending = await Payment.find({ status: 'pending' }).populate('user', 'username email').sort({ createdAt: 1 });
        res.status(200).json({ success: true, queue: pending });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
