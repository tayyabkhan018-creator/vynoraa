const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

// Public or Authenticated: List all subscription plans
router.get('/subscriptions/plans', paymentController.getSubscriptionPlans);

// Business: Get active subscription plan and campaign quota
router.get(
  '/subscriptions/current',
  requireAuth,
  requireRole('business'),
  paymentController.getCurrentSubscription
);

// Authenticated: Simulate checkout (JazzCash / EasyPaisa / Bank Transfer)
router.post(
  '/payments/checkout/simulate',
  requireAuth,
  paymentController.simulateCheckout
);

// Authenticated: Get payment and escrow ledger
router.get(
  '/payments/history',
  requireAuth,
  paymentController.getPaymentLedger
);

// Authenticated: Get escrow balance and earnings summary
router.get(
  '/payments/escrow/summary',
  requireAuth,
  paymentController.getEscrowSummary
);

module.exports = router;
