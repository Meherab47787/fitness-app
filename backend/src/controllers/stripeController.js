const Stripe = require('stripe');
const prisma = require('../config/database');
const config = require('../config');
const { AppError } = require('../middleware/errorHandler');
const { createNotification } = require('./notificationController');

const stripe = config.stripe.secretKey ? new Stripe(config.stripe.secretKey) : null;

// Create checkout session for subscription
const createCheckoutSession = async (req, res, next) => {
  try {
    if (!stripe) {
      throw new AppError('Payment service not configured', 503);
    }

    const { priceId } = req.body;

    // Get or create Stripe customer
    let customerId = req.user.stripeCustomerId;

    if (!customerId) {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
      });

      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: { userId: user.id },
      });

      await prisma.user.update({
        where: { id: req.user.id },
        data: { stripeCustomerId: customer.id },
      });

      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId || config.stripe.priceMonthly,
          quantity: 1,
        },
      ],
      success_url: `${config.frontendUrl}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.frontendUrl}/subscription/cancel`,
      metadata: { userId: req.user.id },
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    next(error);
  }
};

// Create customer portal session
const createPortalSession = async (req, res, next) => {
  try {
    if (!stripe) {
      throw new AppError('Payment service not configured', 503);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user.stripeCustomerId) {
      throw new AppError('No billing information found', 400);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${config.frontendUrl}/settings/subscription`,
    });

    res.json({ url: session.url });
  } catch (error) {
    next(error);
  }
};

// Get subscription status
const getSubscriptionStatus = async (req, res, next) => {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId: req.user.id },
    });

    if (!subscription) {
      return res.json({
        status: 'INACTIVE',
        hasSubscription: false,
      });
    }

    res.json({
      status: subscription.status,
      hasSubscription: subscription.status === 'ACTIVE' || subscription.status === 'TRIALING',
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    });
  } catch (error) {
    next(error);
  }
};

// Get available plans
const getPlans = async (req, res, next) => {
  try {
    if (!stripe) {
      return res.json({
        plans: [
          {
            id: 'price_monthly',
            name: 'Monthly Plan',
            price: 29.99,
            interval: 'month',
            features: [
              'Unlimited training plans',
              'AI-powered recommendations',
              'Progress tracking',
              'Chat with trainer',
            ],
          },
          {
            id: 'price_yearly',
            name: 'Yearly Plan',
            price: 299.99,
            interval: 'year',
            features: [
              'All monthly features',
              '2 months free',
              'Priority support',
              'Advanced analytics',
            ],
          },
        ],
      });
    }

    const prices = await stripe.prices.list({
      active: true,
      expand: ['data.product'],
    });

    const plans = prices.data
      .filter((price) => price.type === 'recurring')
      .map((price) => ({
        id: price.id,
        name: price.product.name,
        description: price.product.description,
        price: price.unit_amount / 100,
        currency: price.currency,
        interval: price.recurring.interval,
        intervalCount: price.recurring.interval_count,
      }));

    res.json({ plans });
  } catch (error) {
    next(error);
  }
};

// Webhook handler
const handleWebhook = async (req, res, next) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: 'Payment service not configured' });
    }

    const sig = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        config.stripe.webhookSecret
      );
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        await handleCheckoutComplete(session);
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        await handleSubscriptionUpdate(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await handlePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

// Helper functions for webhook handlers
async function handleCheckoutComplete(session) {
  const userId = session.metadata?.userId;
  if (!userId) return;

  const subscriptionId = session.subscription;
  if (!subscriptionId) return;

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  await prisma.subscription.upsert({
    where: { userId },
    update: {
      stripeSubscriptionId: subscription.id,
      stripePriceId: subscription.items.data[0].price.id,
      status: mapStripeStatus(subscription.status),
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    },
    create: {
      userId,
      stripeSubscriptionId: subscription.id,
      stripePriceId: subscription.items.data[0].price.id,
      status: mapStripeStatus(subscription.status),
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    },
  });

  await createNotification(
    userId,
    'PAYMENT',
    'Subscription Activated',
    'Your subscription has been activated successfully!'
  );
}

async function handleSubscriptionUpdate(subscription) {
  const dbSubscription = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (!dbSubscription) return;

  await prisma.subscription.update({
    where: { id: dbSubscription.id },
    data: {
      status: mapStripeStatus(subscription.status),
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    },
  });
}

async function handleSubscriptionDeleted(subscription) {
  const dbSubscription = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (!dbSubscription) return;

  await prisma.subscription.update({
    where: { id: dbSubscription.id },
    data: {
      status: 'CANCELLED',
    },
  });

  await createNotification(
    dbSubscription.userId,
    'PAYMENT',
    'Subscription Cancelled',
    'Your subscription has been cancelled.'
  );
}

async function handlePaymentFailed(invoice) {
  const customerId = invoice.customer;

  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId },
  });

  if (!user) return;

  await prisma.subscription.updateMany({
    where: { userId: user.id },
    data: { status: 'PAST_DUE' },
  });

  await createNotification(
    user.id,
    'PAYMENT',
    'Payment Failed',
    'Your subscription payment failed. Please update your payment method.'
  );
}

function mapStripeStatus(status) {
  const statusMap = {
    active: 'ACTIVE',
    canceled: 'CANCELLED',
    incomplete: 'INACTIVE',
    incomplete_expired: 'INACTIVE',
    past_due: 'PAST_DUE',
    trialing: 'TRIALING',
    unpaid: 'PAST_DUE',
  };
  return statusMap[status] || 'INACTIVE';
}

module.exports = {
  createCheckoutSession,
  createPortalSession,
  getSubscriptionStatus,
  getPlans,
  handleWebhook,
};
