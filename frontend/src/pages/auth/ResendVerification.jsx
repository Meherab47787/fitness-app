import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { authApi } from '../../services/api';

const ResendVerification = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      await authApi.resendVerification(data.email);
      setIsSubmitted(true);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send verification email');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-primary-600/20 rounded-full flex items-center justify-center mb-6">
          <EnvelopeIcon className="h-8 w-8 text-primary-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Check your email</h2>
        <p className="text-secondary-400 mb-6">
          If an account exists with that email and is unverified, we&apos;ve sent a new verification link.
        </p>
        <Link to="/login" className="btn-primary">
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-2">Resend verification email</h2>
      <p className="text-secondary-400 mb-6">
        Enter your email address and we&apos;ll send you a new verification link.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Email address</label>
          <input
            type="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            placeholder="you@example.com"
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Invalid email address',
              },
            })}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
          )}
        </div>

        <button type="submit" className="btn-primary w-full" disabled={isLoading}>
          {isLoading ? 'Sending...' : 'Send verification email'}
        </button>
      </form>

      <p className="mt-6 text-center text-secondary-400">
        Remember your password?{' '}
        <Link to="/login" className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default ResendVerification;
