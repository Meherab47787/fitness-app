const { validationResult } = require('express-validator');

// Format field name to be more readable
const formatFieldName = (field) => {
  if (!field) return '';
  return field
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
};

// Get a user-friendly message for common validation errors
const getReadableMessage = (err) => {
  const field = formatFieldName(err.path);

  // If there's already a custom message that's not a generic validator message
  if (err.msg && !err.msg.includes('Invalid value')) {
    return err.msg;
  }

  // Handle specific validation types
  switch (err.type) {
    case 'field':
      if (err.msg === 'Invalid value') {
        return `${field} is invalid`;
      }
      break;
  }

  // Handle specific validators
  if (err.msg === 'Invalid value' && err.path) {
    return `Please provide a valid ${field.toLowerCase()}`;
  }

  return err.msg || `${field} is invalid`;
};

const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = errors.array().map((err) => ({
      field: err.path,
      message: getReadableMessage(err),
    }));

    // Create a summary message from the first error
    const firstError = extractedErrors[0];
    const summaryMessage = firstError.message;

    return res.status(400).json({
      error: summaryMessage,
      details: extractedErrors,
    });
  };
};

module.exports = validate;
