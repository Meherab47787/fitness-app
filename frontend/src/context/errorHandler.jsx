import { createContext, useContext, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';

const ErrorContext = createContext(null);

// Error types for categorization
export const ErrorTypes = {
  NETWORK: 'NETWORK',
  VALIDATION: 'VALIDATION',
  AUTH: 'AUTH',
  SERVER: 'SERVER',
  UNKNOWN: 'UNKNOWN',
};

// Categorize errors based on response
const categorizeError = (error) => {
  if (!error.response) {
    return ErrorTypes.NETWORK;
  }

  const status = error.response.status;

  if (status === 401 || status === 403) {
    return ErrorTypes.AUTH;
  }

  if (status === 400 || status === 422) {
    return ErrorTypes.VALIDATION;
  }

  if (status >= 500) {
    return ErrorTypes.SERVER;
  }

  return ErrorTypes.UNKNOWN;
};

// Get user-friendly message
const getErrorMessage = (error) => {
  // Handle validation errors with specific field messages
  if (error.response?.data?.details && Array.isArray(error.response.data.details)) {
    const details = error.response.data.details;
    // Return the first specific error message
    if (details.length > 0) {
      const firstError = details[0];
      // Format field name to be more readable
      const fieldName = firstError.field
        ? firstError.field.charAt(0).toUpperCase() + firstError.field.slice(1).replace(/([A-Z])/g, ' $1')
        : '';

      // If message already contains the field context, use it directly
      if (firstError.message && !firstError.message.toLowerCase().includes('invalid value')) {
        return firstError.message;
      }

      // Otherwise, construct a clear message
      return fieldName ? `${fieldName}: ${firstError.message}` : firstError.message;
    }
  }

  // If error has a response with a specific message (not generic "Validation failed")
  if (error.response?.data?.error && error.response.data.error !== 'Validation failed') {
    return error.response.data.error;
  }

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  // Network errors
  if (!error.response) {
    if (error.message === 'Network Error') {
      return 'Unable to connect to server. Please check your internet connection.';
    }
    return error.message || 'A network error occurred';
  }

  // Status-based messages
  const status = error.response.status;

  switch (status) {
    case 400:
      return 'Invalid request. Please check your input.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return error.response?.data?.error || 'This record already exists.';
    case 422:
      return 'Please check your input and try again.';
    case 429:
      return 'Too many requests. Please try again later.';
    case 500:
      return 'An internal server error occurred. Please try again.';
    case 502:
    case 503:
    case 504:
      return 'Service temporarily unavailable. Please try again later.';
    default:
      return 'An unexpected error occurred. Please try again.';
  }
};

export const ErrorProvider = ({ children }) => {
  const handleError = useCallback((error, customMessage = null) => {
    const errorType = categorizeError(error);
    const message = customMessage || getErrorMessage(error);

    // Log error in development
    if (import.meta.env.DEV) {
      console.error('Error caught by global handler:', {
        type: errorType,
        message,
        error,
        response: error.response?.data,
      });
    }

    // Show toast notification
    toast.error(message, {
      id: `error-${Date.now()}`, // Prevent duplicate toasts
    });

    return { type: errorType, message };
  }, []);

  const handleSuccess = useCallback((message) => {
    toast.success(message);
  }, []);

  const handleInfo = useCallback((message) => {
    toast(message, {
      icon: 'ℹ️',
    });
  }, []);

  const value = useMemo(() => ({
    handleError,
    handleSuccess,
    handleInfo,
    ErrorTypes,
  }), [handleError, handleSuccess, handleInfo]);

  return (
    <ErrorContext.Provider value={value}>
      {children}
    </ErrorContext.Provider>
  );
};

export const useError = () => {
  const context = useContext(ErrorContext);
  if (!context) {
    throw new Error('useError must be used within an ErrorProvider');
  }
  return context;
};

export default ErrorContext;
