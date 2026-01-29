const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authController = require('../controllers/authController');

const router = express.Router();

// Register
router.post(
  '/register',
  validate([
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain uppercase, lowercase, and number'),
    body('firstName').trim().notEmpty().withMessage('First name required'),
    body('lastName').trim().notEmpty().withMessage('Last name required'),
    body('role').optional().isIn(['CLIENT', 'TRAINER']),
  ]),
  authController.register
);

// Login
router.post(
  '/login',
  validate([
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
  ]),
  authController.login
);

// Refresh token
router.post(
  '/refresh',
  validate([body('refreshToken').notEmpty().withMessage('Refresh token required')]),
  authController.refreshToken
);

// Logout
router.post('/logout', authenticate, authController.logout);

// Forgot password
router.post(
  '/forgot-password',
  validate([body('email').isEmail().normalizeEmail().withMessage('Valid email required')]),
  authController.forgotPassword
);

// Reset password
router.post(
  '/reset-password',
  validate([
    body('token').notEmpty().withMessage('Reset token required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ]),
  authController.resetPassword
);

// Verify email
router.post(
  '/verify-email',
  validate([body('token').notEmpty().withMessage('Verification token required')]),
  authController.verifyEmail
);

// Resend verification email
router.post(
  '/resend-verification',
  validate([body('email').isEmail().normalizeEmail().withMessage('Valid email required')]),
  authController.resendVerification
);

// Get profile
router.get('/profile', authenticate, authController.getProfile);

// Update profile
router.put(
  '/profile',
  authenticate,
  validate([
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('phone').optional().trim(),
  ]),
  authController.updateProfile
);

// Change password
router.put(
  '/change-password',
  authenticate,
  validate([
    body('currentPassword').notEmpty().withMessage('Current password required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ]),
  authController.changePassword
);

module.exports = router;
