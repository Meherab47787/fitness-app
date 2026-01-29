const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const scheduledTrainingController = require('../controllers/scheduledTrainingController');

const router = express.Router();

router.use(authenticate);

// Get scheduled trainings
router.get(
  '/',
  validate([
    query('userId').optional().isUUID(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('isCompleted').optional().isBoolean(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ]),
  scheduledTrainingController.getScheduledTrainings
);

// Get single scheduled training
router.get(
  '/:id',
  validate([param('id').isUUID()]),
  scheduledTrainingController.getScheduledTraining
);

// Create scheduled training
router.post(
  '/',
  validate([
    body('title').trim().notEmpty().withMessage('Title required'),
    body('scheduledAt').isISO8601().withMessage('Valid date required'),
    body('userId').optional().isUUID(),
    body('planId').optional().isUUID(),
    body('description').optional().trim(),
    body('duration').optional().isInt({ min: 1 }),
    body('notes').optional().trim(),
  ]),
  scheduledTrainingController.createScheduledTraining
);

// Update scheduled training
router.put(
  '/:id',
  validate([
    param('id').isUUID(),
    body('title').optional().trim().notEmpty(),
    body('scheduledAt').optional().isISO8601(),
    body('description').optional().trim(),
    body('duration').optional().isInt({ min: 1 }),
    body('notes').optional().trim(),
    body('isCompleted').optional().isBoolean(),
  ]),
  scheduledTrainingController.updateScheduledTraining
);

// Delete scheduled training
router.delete(
  '/:id',
  validate([param('id').isUUID()]),
  scheduledTrainingController.deleteScheduledTraining
);

// Mark training as completed
router.post(
  '/:id/complete',
  validate([param('id').isUUID(), body('notes').optional().trim()]),
  scheduledTrainingController.completeTraining
);

module.exports = router;
