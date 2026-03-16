const express = require('express');
const { pool } = require('../db/config');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Create payment intent
router.post('/create-intent', asyncHandler(async (req, res) => {
  const { appointmentId, amount, currency = 'usd', paymentMethod } = req.body;

  if (!appointmentId || !amount) {
    return res.status(400).json({ error: 'Appointment ID and amount are required' });
  }

  // In production, integrate with Stripe
  const paymentIntent = {
    id: 'pi_' + Date.now(),
    amount: amount * 100, // Stripe uses cents
    currency,
    status: 'requires_payment_method',
    clientSecret: 'secret_' + Date.now()
  };

  res.json({
    paymentIntent,
    clientSecret: paymentIntent.clientSecret
  });
}));

// Confirm payment
router.post('/confirm', asyncHandler(async (req, res) => {
  const { paymentIntentId } = req.body;

  // In production, confirm with Stripe
  res.json({
    success: true,
    message: 'Payment confirmed',
    paymentId: paymentIntentId
  });
}));

// Payment webhook
router.post('/webhook', asyncHandler(async (req, res) => {
  // Handle Stripe webhooks
  res.json({ received: true });
}));

// Get payment history
router.get('/history', asyncHandler(async (req, res) => {
  // Mock payment history
  res.json({
    payments: [
      {
        id: 'pay_1',
        amount: 50.00,
        status: 'completed',
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        description: 'Consultation with Dr. Smith'
      }
    ]
  });
}));

// Get payment by ID
router.get('/:id', asyncHandler(async (req, res) => {
  res.json({
    payment: {
      id: req.params.id,
      amount: 50.00,
      status: 'completed',
      date: new Date().toISOString()
    }
  });
}));

// Request refund
router.post('/refund', asyncHandler(async (req, res) => {
  const { paymentId, reason } = req.body;

  // In production, process refund through payment gateway
  res.json({
    success: true,
    message: 'Refund processed',
    refundId: 'ref_' + Date.now()
  });
}));

// Get available payment methods
router.get('/methods', asyncHandler(async (req, res) => {
  res.json({
    methods: [
      { id: 'card', name: 'Credit/Debit Card', enabled: true },
      { id: 'mobile_money', name: 'Mobile Money', enabled: true },
      { id: 'ussd', name: 'USSD', enabled: true },
      { id: 'bank_transfer', name: 'Bank Transfer', enabled: true }
    ]
  });
}));

// Insurance claim
router.post('/insurance/claim', asyncHandler(async (req, res) => {
  const { appointmentId, insuranceProvider, policyNumber } = req.body;

  // In production, integrate with insurance providers
  res.json({
    claimId: 'claim_' + Date.now(),
    status: 'submitted',
    message: 'Insurance claim submitted successfully'
  });
}));

module.exports = router;
