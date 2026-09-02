const crypto = require('crypto');
const Payment = require('../models/Payment');
const Team = require('../models/Team');

exports.razorpayWebhook = async (req, res) => {
    try {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

        // Verify webhook signature (Requires raw body normally, assuming express parses it properly)
        const shasum = crypto.createHmac('sha256', secret);
        shasum.update(JSON.stringify(req.body));
        const digest = shasum.digest('hex');

        if (digest !== req.headers['x-razorpay-signature']) {
            return res.status(400).json({ error: 'Invalid signature' });
        }

        const { event, payload } = req.body;

        if (event === 'payment.captured') {
            const paymentEntity = payload.payment.entity;
            const orderId = paymentEntity.order_id;

            const paymentRecord = await Payment.findOne({ providerOrderId: orderId });

            if (paymentRecord && paymentRecord.status !== 'paid') {
                paymentRecord.status = 'paid';
                paymentRecord.providerPaymentId = paymentEntity.id;
                await paymentRecord.save();

                if (paymentRecord.team) {
                    await Team.findByIdAndUpdate(paymentRecord.team, { paid: true });
                }
            }
        }

        res.status(200).json({ status: 'ok' });
    } catch (err) {
        console.error('Webhook error:', err);
        res.status(500).json({ error: err.message });
    }
};
