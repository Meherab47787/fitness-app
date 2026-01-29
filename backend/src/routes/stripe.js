const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const stripeController = require('../controllers/stripeController');

const router = express.Router();

// Webhook endpoint (no auth, raw body)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  stripeController.handleWebhook
);

// Protected routes
router.use(authenticate);

// Get available plans
router.get('/plans', stripeController.getPlans);

// Get subscription status
router.get('/subscription', stripeController.getSubscriptionStatus);

// Create checkout session
router.post(
  '/create-checkout-session',
  validate([body('priceId').optional().trim()]),
  stripeController.createCheckoutSession
);

// Create customer portal session
router.post('/create-portal-session', stripeController.createPortalSession);

module.exports = router;
