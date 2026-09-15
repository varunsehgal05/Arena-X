const { PaymentRequest, WalletTransaction } = require('../models/index');
const User = require('../models/User');
const mongoose = require('mongoose');

exports.getAdminQueue = async (req, res) => {
    try {
        const pending = await PaymentRequest.find({ status: { $in: ['pending', 'in_review'] } })
            .populate('user', 'username email name')
            .sort({ createdAt: 1 });
        res.status(200).json({ success: true, queue: pending });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.adminApproveDeposit = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { paymentId, adminNote } = req.body;
        const payment = await PaymentRequest.findOneAndUpdate(
            { _id: paymentId, type: 'deposit', status: { $in: ['pending', 'in_review'] } },
            { $set: { status: 'approved', reviewedBy: req.user.id, reviewedAt: new Date(), adminNote } },
            { new: true, session }
        );
        if (!payment) throw new Error('Payment not found, or has already been processed.');

        const user = await User.findById(payment.user).session(session);
        const oldBalance = user.walletBalance || 0;
        const newBalance = oldBalance + payment.amount;
        user.walletBalance = newBalance;
        await user.save({ session });

        const transaction = new WalletTransaction({
            user: user._id,
            type: 'credit',
            amount: payment.amount,
            reference: 'ARENA-DEP-' + payment._id.toString().slice(-6).toUpperCase(),
            description: 'Deposit Approved',
            balanceBefore: oldBalance,
            balanceAfter: newBalance,
            status: 'completed'
        });
        await transaction.save({ session });

        await session.commitTransaction();
        session.endSession();
        res.status(200).json({ success: true, message: 'Deposit approved and wallet credited.' });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        res.status(400).json({ success: false, message: err.message });
    }
};

exports.adminRejectDeposit = async (req, res) => {
    try {
        const { paymentId, rejectionReason } = req.body;
        const payment = await PaymentRequest.findOneAndUpdate(
            { _id: paymentId, type: 'deposit', status: { $in: ['pending', 'in_review'] } },
            { $set: { status: 'rejected', adminNote: rejectionReason || 'Failed verification', reviewedBy: req.user.id, reviewedAt: new Date() } },
            { new: true }
        );
        if (!payment) return res.status(400).json({ success: false, message: 'Deposit already processed or not found' });
        res.status(200).json({ success: true, message: 'Deposit rejected safely.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.adminApproveWithdrawal = async (req, res) => {
    try {
        const { paymentId, payoutUtr, adminNote } = req.body;
        const payment = await PaymentRequest.findOneAndUpdate(
            { _id: paymentId, type: 'withdraw', status: { $in: ['pending', 'in_review'] } },
            { $set: { status: 'approved', adminNote: adminNote ? adminNote + ` (UTR: ${payoutUtr})` : `UTR: ${payoutUtr}`, reviewedBy: req.user.id, reviewedAt: new Date() } },
            { new: true }
        );
        if (!payment) return res.status(400).json({ success: false, message: 'Withdrawal already processed or not found' });
        res.status(200).json({ success: true, message: 'Withdrawal officially completed.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.adminRejectWithdrawal = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { paymentId, rejectionReason } = req.body;
        const payment = await PaymentRequest.findOneAndUpdate(
            { _id: paymentId, type: 'withdraw', status: { $in: ['pending', 'in_review'] } },
            { $set: { status: 'rejected', adminNote: rejectionReason || 'Rejected by Admin', reviewedBy: req.user.id, reviewedAt: new Date() } },
            { new: true, session }
        );
        if (!payment) throw new Error('Withdrawal already processed');

        const user = await User.findById(payment.user).session(session);
        const oldBalance = user.walletBalance;
        const newBalance = oldBalance + payment.amount;
        user.walletBalance = newBalance;
        await user.save({ session });

        const transaction = new WalletTransaction({
            user: user._id,
            type: 'credit',
            amount: payment.amount,
            reference: 'ARENA-WDR-' + payment._id.toString().slice(-6).toUpperCase() + '-REFUND',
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
        const payments = await PaymentRequest.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, payments });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
