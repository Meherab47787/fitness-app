const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const clientController = require('../controllers/clientController');

const router = express.Router();

// All routes require authentication and trainer/admin role
router.use(authenticate);
router.use(authorize('TRAINER', 'ADMIN'));

// Get all clients
router.get(
  '/',
  validate([
    query('search').optional().trim(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ]),
  clientController.getClients
);

// Get single client
router.get(
  '/:id',
  validate([param('id').isUUID()]),
  clientController.getClient
);

// Add new client
router.post(
  '/',
  validate([
    body('email').isEmail().normalizeEmail(),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('phone').optional().trim(),
    body('password').optional().isLength({ min: 8 }),
  ]),
  clientController.addClient
);

// Update client
router.put(
  '/:id',
  validate([
    param('id').isUUID(),
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('phone').optional().trim(),
    body('isActive').optional().isBoolean(),
  ]),
  clientController.updateClient
);

// Delete client
router.delete(
  '/:id',
  validate([param('id').isUUID()]),
  clientController.deleteClient
);

// Get client's training calendar
router.get(
  '/:id/calendar',
  validate([
    param('id').isUUID(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ]),
  clientController.getClientCalendar
);

module.exports = router;
