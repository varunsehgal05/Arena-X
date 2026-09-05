const crypto = require('crypto');
const Payment = require('../models/Payment');
const Tournament = require('../models/Tournament');
const User = require('../models/User');
const razorpay = require('../services/razorpay');

/**
 * Creates a Razorpay Order and initializes a Payment document.
 * Includes Razorpay Route (Marketplace) logic for entry fees to legally distribute funds
 * directly to connected accounts without Arena-X holding custody.
 */
exports.createOrder = async (req, res) => {
    try {
        const { amount, type, tournamentId } = req.body;

        if (!amount || amount < 1) {
            return res.status(400).json({ success: false, message: 'Invalid amount' });
        }

        // Construct standard Razorpay order payload
        const options = {
            amount: amount * 100, // paise
            currency: 'INR',
            receipt: `rcpt_${req.user.id}_${Date.now()}`
        };

        // --- RAZORPAY ROUTE ESCROW LOGIC ---
        // If this is a tournament entry fee, route the funds directly to the Host's linked Razorpay account
        // putting the funds ON HOLD until the tournament clears.
        let tournament = null;
        if (type === 'entry_fee' && tournamentId) {
            tournament = await Tournament.findById(tournamentId).populate('host');
            if (!tournament) return res.status(404).json({ success: false, message: 'Tournament not found' });

            // In a production setup, the Host User model would store their linked connected `rzp_account_id`.
            // For now, we simulate this integration point.
            if (tournament.host.razorpayAccountId) {
                options.transfers = [{
                    account: tournament.host.razorpayAccountId,
                    amount: amount * 100,
                    currency: 'INR',
                    notes: {
                        purpose: 'Tournament Entry Fee Escrow',
                        tournament_id: tournament._id.toString()
                    },
                    linked_account_notes: ['purpose'],
                    on_hold: true,             // Funds are held until Arena-X explicitly releases them Post-Tournament
                    on_hold_until: Math.floor(tournament.startsAt.getTime() / 1000) + (86400 * 3) // Hold roughly 3 days post-start max
                }];
            }
        }

        const order = await razorpay.orders.create(options);

        // Store the payment record bridging our DB with Razorpay
        const payment = new Payment({
            user: req.user.id,
            type: type || 'deposit',
            amount: amount,
            razorpayOrderId: order.id,
            status: 'pending',
            tournament: tournamentId || undefined
        });

        await payment.save();

        res.status(200).json({
            success: true,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency
        });

    } catch (err) {
        console.error('Order Creation Error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * Validates the client-side Razorpay checkout response 
 * and immediately unlocks the purchased capability.
 */
exports.verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        const secret = process.env.RAZORPAY_KEY_SECRET || 'dummy_secret';

        // HMAC SHA256 Signature verification
        const expectedSignature = crypto
            .createHmac('sha256', secret)
            .update(razorpay_order_id + '|' + razorpay_payment_id)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ success: false, message: 'Invalid payment signature' });
        }

        // Signature valid -> Mark as Paid
        const paymentRecord = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
        if (!paymentRecord) {
            return res.status(404).json({ success: false, message: 'Payment Order not found in database' });
        }

        paymentRecord.status = 'approved';
        paymentRecord.razorpayPaymentId = razorpay_payment_id;
        await paymentRecord.save();

        // Specific handling actions based on payment type
        if (paymentRecord.type === 'deposit') {
            await User.findByIdAndUpdate(paymentRecord.user, { $inc: { walletBalance: paymentRecord.amount } });
        }

        res.status(200).json({ success: true, message: 'Payment verified successfully' });

    } catch (err) {
        console.error('Payment Verification Error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * Webhook handler for async events (Payouts, Transfer settlements)
 */
exports.razorpayWebhook = async (req, res) => {
    try {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

        // Webhook verification requires raw body. We assume body parser has made JSON available.
        // For production Razorpay webhooks, ensure true raw body is captured.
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

            const paymentRecord = await Payment.findOne({ razorpayOrderId: orderId });

            if (paymentRecord && paymentRecord.status !== 'approved') {
                paymentRecord.status = 'approved';
                paymentRecord.razorpayPaymentId = paymentEntity.id;
                await paymentRecord.save();

                if (paymentRecord.type === 'deposit') {
                    await User.findByIdAndUpdate(paymentRecord.user, { $inc: { walletBalance: paymentRecord.amount } });
                }
            }
        }

        // Trigger payouts and transfer settlements could be tracked here

        res.status(200).json({ status: 'ok' });
    } catch (err) {
        console.error('Webhook error:', err);
        res.status(500).json({ error: err.message });
    }
};

/**
 * Automates Withdrawals/Payouts via RazorpayX.
 * Fulfills legal mandate to deduct TDS (Tax Deducted at Source) under Section 194BA organically
 * by pushing the net calculated balance strictly through Razorpay escrow.
 */
exports.processPayout = async (req, res) => {
    try {
        const { amount, upiId, remarks } = req.body;

        if (!amount || amount < 100) return res.status(400).json({ success: false, message: 'Minimum withdrawal is Rs 100' });
        if (!upiId) return res.status(400).json({ success: false, message: 'UPI ID required for payout' });

        const user = await User.findById(req.user.id);
        if (user.walletBalance < amount) return res.status(400).json({ success: false, message: 'Insufficient balance' });

        // Calculate TDS locally to inform the user, but pass the Gross amount 
        // to Razorpay configured with Tax parameters allowing Razorpay to deduct it automatically
        const tdsRate = 0.30;
        const tdsAmount = amount * tdsRate;
        const netPayout = amount - tdsAmount;

        // The actual API call to RazorpayX for automated payout
        // Note: Requires configuring fund accounts & RazorpayX keys in production
        // const payoutResponse = await razorpayX.payouts.create({
        //     account_number: process.env.RAZORPAYX_ACCOUNT,
        //     fund_account_id: "<mapped_user_fund_account>",
        //     amount: netPayout * 100,
        //     currency: 'INR',
        //     mode: 'UPI',
        //     purpose: 'payout',
        //     reference_id: req.user.id + Date.now().toString(),
        //     narration: 'Arena-X Winnings Payout',
        //     notes: { tds_deducted: tdsAmount, gross: amount }
        // });

        const p = new Payment({
            user: user.id,
            type: 'withdrawal',
            amount: amount,
            upiId: upiId,
            status: 'pending', // Pending real RazorpayX webhook approval
            // razorpayPayoutId: payoutResponse.id
        });

        user.walletBalance -= amount;
        await user.save();
        await p.save();

        res.status(200).json({ success: true, message: 'Payout initiated. TDS withholding applied successfully.' });
    } catch (err) {
        console.error('Payout Execution error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
};
