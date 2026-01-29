import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  CheckIcon,
  CreditCardIcon,
  ArrowTopRightOnSquareIcon,
  SparklesIcon,
  ShieldCheckIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { stripeApi } from '../../services/api';
import useAuthStore from '../../context/authStore';

const Subscription = () => {
  const location = useLocation();
  const { user } = useAuthStore();
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [plansRes, subRes] = await Promise.all([
          stripeApi.getPlans(),
          stripeApi.getSubscription(),
        ]);
        setPlans(plansRes.data.plans || []);
        setSubscription(subRes.data.subscription);
      } catch (error) {
        console.error('Failed to fetch subscription data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    // Handle redirect from Stripe
    if (location.pathname.includes('/success')) {
      toast.success('Subscription activated successfully!');
    } else if (location.pathname.includes('/cancel')) {
      toast.error('Subscription was cancelled');
    }
  }, [location.pathname]);

  const handleSubscribe = async (priceId) => {
    setProcessingPlan(priceId);
    try {
      const response = await stripeApi.createCheckoutSession(priceId);
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Failed to start checkout');
      setProcessingPlan(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const response = await stripeApi.createPortalSession();
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Failed to open billing portal');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'badge-success',
      trialing: 'badge-primary',
      past_due: 'badge-warning',
      canceled: 'badge-danger',
      incomplete: 'badge-warning',
    };
    return styles[status] || 'badge-secondary';
  };

  const planFeatures = {
    basic: [
      'Up to 5 clients',
      'Basic training plans',
      'Exercise library access',
      'Email support',
    ],
    pro: [
      'Up to 25 clients',
      'AI-powered training plans',
      'Advanced analytics',
      'Priority support',
      'Custom branding',
    ],
    enterprise: [
      'Unlimited clients',
      'AI-powered training plans',
      'White-label solution',
      'API access',
      'Dedicated account manager',
      '24/7 phone support',
    ],
  };

  const planIcons = {
    basic: ShieldCheckIcon,
    pro: SparklesIcon,
    enterprise: BoltIcon,
  };

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-700 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 bg-secondary-700 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="section-title mb-2">Subscription</h1>
        <p className="text-secondary-400">
          Choose the plan that best fits your needs
        </p>
      </div>

      {/* Current Subscription */}
      {subscription && (
        <div className="card p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-600/20 rounded-lg">
                <CreditCardIcon className="h-6 w-6 text-primary-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Current Subscription</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-secondary-300 capitalize">
                    {subscription.planName || 'Free'}
                  </span>
                  <span className={`badge ${getStatusBadge(subscription.status)}`}>
                    {subscription.status}
                  </span>
                </div>
              </div>
            </div>

            {subscription.status === 'active' && (
              <div className="flex flex-col sm:items-end gap-2">
                <p className="text-sm text-secondary-400">
                  Next billing date:{' '}
                  <span className="text-white">
                    {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                </p>
                <button
                  onClick={handleManageSubscription}
                  className="btn-secondary flex items-center gap-2"
                >
                  Manage Subscription
                  <ArrowTopRightOnSquareIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.length > 0 ? (
          plans.map((plan) => {
            const isCurrentPlan = subscription?.stripePriceId === plan.priceId;
            const features = planFeatures[plan.name?.toLowerCase()] || planFeatures.basic;
            const IconComponent = planIcons[plan.name?.toLowerCase()] || ShieldCheckIcon;
            const isPopular = plan.name?.toLowerCase() === 'pro';

            return (
              <div
                key={plan.priceId}
                className={`card p-6 relative ${
                  isPopular ? 'border-primary-500 ring-2 ring-primary-500/20' : ''
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <div className={`inline-flex p-3 rounded-lg mb-4 ${
                    isPopular ? 'bg-primary-600/20' : 'bg-secondary-700'
                  }`}>
                    <IconComponent className={`h-8 w-8 ${
                      isPopular ? 'text-primary-400' : 'text-secondary-400'
                    }`} />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">{plan.name}</h3>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold text-white">
                      ${(plan.amount / 100).toFixed(0)}
                    </span>
                    <span className="text-secondary-400">/{plan.interval}</span>
                  </div>
                </div>

                <ul className="space-y-3 mb-6">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <CheckIcon className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-secondary-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan.priceId)}
                  disabled={isCurrentPlan || processingPlan === plan.priceId}
                  className={`w-full ${
                    isCurrentPlan
                      ? 'btn-secondary cursor-not-allowed'
                      : isPopular
                      ? 'btn-primary'
                      : 'btn-outline'
                  }`}
                >
                  {processingPlan === plan.priceId
                    ? 'Processing...'
                    : isCurrentPlan
                    ? 'Current Plan'
                    : 'Subscribe'}
                </button>
              </div>
            );
          })
        ) : (
          // Default plans if none from API
          <>
            <PlanCard
              name="Basic"
              price={9}
              interval="month"
              features={planFeatures.basic}
              Icon={ShieldCheckIcon}
              onSubscribe={() => toast.error('Plans not configured yet')}
            />
            <PlanCard
              name="Pro"
              price={29}
              interval="month"
              features={planFeatures.pro}
              Icon={SparklesIcon}
              isPopular
              onSubscribe={() => toast.error('Plans not configured yet')}
            />
            <PlanCard
              name="Enterprise"
              price={99}
              interval="month"
              features={planFeatures.enterprise}
              Icon={BoltIcon}
              onSubscribe={() => toast.error('Plans not configured yet')}
            />
          </>
        )}
      </div>

      {/* FAQ */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-white mb-6">Frequently Asked Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="font-medium text-white mb-2">Can I cancel anytime?</h3>
            <p className="text-secondary-400 text-sm">
              Yes, you can cancel your subscription at any time. You'll continue to have access
              until the end of your current billing period.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="font-medium text-white mb-2">How do I upgrade or downgrade?</h3>
            <p className="text-secondary-400 text-sm">
              You can change your plan at any time through the billing portal. Changes take
              effect immediately with prorated charges.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="font-medium text-white mb-2">Is there a free trial?</h3>
            <p className="text-secondary-400 text-sm">
              Yes, all paid plans come with a 14-day free trial. You won't be charged until
              the trial period ends.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="font-medium text-white mb-2">What payment methods do you accept?</h3>
            <p className="text-secondary-400 text-sm">
              We accept all major credit cards (Visa, Mastercard, American Express) and some
              local payment methods through Stripe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const PlanCard = ({ name, price, interval, features, Icon, isPopular, onSubscribe, disabled }) => (
  <div
    className={`card p-6 relative ${
      isPopular ? 'border-primary-500 ring-2 ring-primary-500/20' : ''
    }`}
  >
    {isPopular && (
      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
        <span className="bg-primary-600 text-white text-xs font-medium px-3 py-1 rounded-full">
          Most Popular
        </span>
      </div>
    )}

    <div className="text-center mb-6">
      <div className={`inline-flex p-3 rounded-lg mb-4 ${
        isPopular ? 'bg-primary-600/20' : 'bg-secondary-700'
      }`}>
        <Icon className={`h-8 w-8 ${
          isPopular ? 'text-primary-400' : 'text-secondary-400'
        }`} />
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{name}</h3>
      <div className="flex items-baseline justify-center gap-1">
        <span className="text-4xl font-bold text-white">${price}</span>
        <span className="text-secondary-400">/{interval}</span>
      </div>
    </div>

    <ul className="space-y-3 mb-6">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-3">
          <CheckIcon className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
          <span className="text-secondary-300">{feature}</span>
        </li>
      ))}
    </ul>

    <button
      onClick={onSubscribe}
      disabled={disabled}
      className={`w-full ${isPopular ? 'btn-primary' : 'btn-outline'}`}
    >
      Subscribe
    </button>
  </div>
);

export default Subscription;
