const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { PaymentRequest, User, WalletTransaction } = require('../models/index');

router.post('/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-webhook-signature'];
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || 'fallback_secret_key';
    
    if (!signature) {
      return res.status(401).json({ success: false, message: 'Missing signature header' });
    }

    // Verify HMAC-SHA256 signature over stringified body
    const hmac = crypto.createHmac('sha256', secret);
    const bodyStr = JSON.stringify(req.body);
    hmac.update(bodyStr);
    const expectedSignature = hmac.digest('hex');

    if (signature !== expectedSignature) {
      return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
    }

    const { paymentRequestId, status, amount, userId } = req.body;
    
    if (!paymentRequestId || !status || !amount || !userId) {
      return res.status(400).json({ success: false, message: 'Missing required payload fields' });
    }

    if (status === 'approved') {
      const payment = await PaymentRequest.findById(paymentRequestId);
      if (!payment) {
        return res.status(404).json({ success: false, message: 'Payment request not found' });
      }

      if (payment.status === 'approved') {
        return res.status(200).json({ success: true, message: 'Webhook processed (already approved)' });
      }

      payment.status = 'approved';
      payment.reviewedAt = new Date();
      await payment.save();

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      user.walletBalance += Number(amount);
      await user.save();

      await WalletTransaction.create({
        user: userId,
        type: 'credit',
        amount: Number(amount),
        description: 'Deposit approved via webhook signature verification',
        status: 'completed',
        reference: paymentRequestId
      });
    }

    res.status(200).json({ success: true, message: 'Webhook processed successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
