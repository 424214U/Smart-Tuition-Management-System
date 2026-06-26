const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Fee = require('../models/Fee');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Create Order
router.post('/order', auth, requireRole('student'), async (req, res) => {
    try {
        const { amount, currency = 'INR', feeId } = req.body;

        // Create Razorpay Order
        // Amount is in paisa (100 paisa = 1 INR)
        const options = {
            amount: amount * 100,
            currency,
            receipt: `fee_${feeId}_${Date.now()}`,
        };

        const order = await razorpay.orders.create(options);
        res.json(order);
    } catch (error) {
        console.error('Razorpay Order Error:', error);
        res.status(500).json({ message: 'Failed to create payment order.' });
    }
});

// Verify Payment
router.post('/verify', auth, requireRole('student'), async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, feeId, amount } = req.body;

        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature === razorpay_signature) {
            // Payment Verified
            const fee = await Fee.findById(feeId);
            if (!fee) return res.status(404).json({ message: 'Fee record not found.' });

            // Update Fee Record
            // We assume full payment for simplicity, or we add to paidAmount
            const paidNow = Number(amount);
            fee.paidAmount = (fee.paidAmount || 0) + paidNow;
            fee.remainingAmount = Math.max(0, fee.totalAmount - fee.paidAmount);

            if (fee.remainingAmount <= 0) fee.status = 'Paid';
            else fee.status = 'Partial';

            fee.razorpayOrderId = razorpay_order_id;
            fee.razorpayPaymentId = razorpay_payment_id;
            fee.razorpaySignature = razorpay_signature;
            fee.paymentDate = new Date();
            // Auto-verified since it's online payment
            fee.verifiedByTeacher = true;

            await fee.save();

            res.json({ message: 'Payment verified and fee updated successfully.', fee });
        } else {
            res.status(400).json({ message: 'Invalid signature. Payment verification failed.' });
        }
    } catch (error) {
        console.error('Razorpay Verify Error:', error);
        res.status(500).json({ message: 'Payment verification failed.' });
    }
});

module.exports = router;
