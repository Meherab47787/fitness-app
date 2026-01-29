import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircleIcon, XCircleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { authApi } from '../../services/api';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [error, setError] = useState('');
  const token = searchParams.get('token');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setStatus('error');
        setError('Invalid verification link');
        return;
      }

      try {
        await authApi.verifyEmail(token);
        setStatus('success');
      } catch (err) {
        setStatus('error');
        setError(err.response?.data?.error || 'Failed to verify email');
      }
    };

    verifyEmail();
  }, [token]);

  if (status === 'verifying') {
    return (
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-primary-600/20 rounded-full flex items-center justify-center mb-6">
          <ArrowPathIcon className="h-8 w-8 text-primary-400 animate-spin" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Verifying your email...</h2>
        <p className="text-secondary-400">Please wait while we verify your email address.</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-green-600/20 rounded-full flex items-center justify-center mb-6">
          <CheckCircleIcon className="h-8 w-8 text-green-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Email Verified!</h2>
        <p className="text-secondary-400 mb-6">
          Your email has been successfully verified. You can now access all features.
        </p>
        <Link to="/login" className="btn-primary">
          Continue to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="text-center">
      <div className="mx-auto w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mb-6">
        <XCircleIcon className="h-8 w-8 text-red-400" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-4">Verification Failed</h2>
      <p className="text-secondary-400 mb-6">{error}</p>
      <div className="space-y-3">
        <Link to="/login" className="btn-primary block">
          Go to Login
        </Link>
        <p className="text-secondary-400 text-sm">
          Need a new verification link?{' '}
          <Link to="/resend-verification" className="link">
            Resend verification email
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
