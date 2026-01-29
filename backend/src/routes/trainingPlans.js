const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const trainingPlanController = require('../controllers/trainingPlanController');

const router = express.Router();

router.use(authenticate);

// Get all training plans
router.get(
  '/',
  validate([
    query('userId').optional().isUUID(),
    query('isTemplate').optional().isBoolean(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ]),
  trainingPlanController.getTrainingPlans
);

// Get single training plan
router.get(
  '/:id',
  validate([param('id').isUUID()]),
  trainingPlanController.getTrainingPlan
);

// Create training plan
router.post(
  '/',
  authorize('TRAINER', 'ADMIN'),
  validate([
    body('name').trim().notEmpty().withMessage('Plan name required'),
    body('description').optional().trim(),
    body('duration').optional().isInt({ min: 1, max: 52 }),
    body('goal').optional().trim(),
    body('userId').optional().isUUID(),
    body('isTemplate').optional().isBoolean(),
    body('exercises').optional().isArray(),
    body('exercises.*.exerciseId').optional().isUUID(),
    body('exercises.*.dayOfWeek').optional().isInt({ min: 0, max: 6 }),
    body('exercises.*.sets').optional().isInt({ min: 1 }),
    body('exercises.*.reps').optional().trim(),
  ]),
  trainingPlanController.createTrainingPlan
);

// Update training plan
router.put(
  '/:id',
  authorize('TRAINER', 'ADMIN'),
  validate([
    param('id').isUUID(),
    body('name').optional().trim().notEmpty(),
    body('description').optional().trim(),
    body('duration').optional().isInt({ min: 1, max: 52 }),
    body('goal').optional().trim(),
    body('isTemplate').optional().isBoolean(),
  ]),
  trainingPlanController.updateTrainingPlan
);

// Delete training plan
router.delete(
  '/:id',
  authorize('TRAINER', 'ADMIN'),
  validate([param('id').isUUID()]),
  trainingPlanController.deleteTrainingPlan
);

// Add exercise to plan
router.post(
  '/:id/exercises',
  authorize('TRAINER', 'ADMIN'),
  validate([
    param('id').isUUID(),
    body('exerciseId').isUUID().withMessage('Exercise ID required'),
    body('dayOfWeek').optional().isInt({ min: 0, max: 6 }),
    body('weekNumber').optional().isInt({ min: 1 }),
    body('sets').optional().isInt({ min: 1 }),
    body('reps').optional().trim(),
    body('weight').optional().trim(),
    body('restSeconds').optional().isInt({ min: 0 }),
    body('duration').optional().isInt({ min: 0 }),
    body('notes').optional().trim(),
  ]),
  trainingPlanController.addExerciseToPlan
);

// Remove exercise from plan
router.delete(
  '/:id/exercises/:exerciseId',
  authorize('TRAINER', 'ADMIN'),
  validate([param('id').isUUID(), param('exerciseId').isUUID()]),
  trainingPlanController.removeExerciseFromPlan
);

// Assign plan to client
router.post(
  '/:id/assign',
  authorize('TRAINER', 'ADMIN'),
  validate([
    param('id').isUUID(),
    body('clientId').isUUID().withMessage('Client ID required'),
  ]),
  trainingPlanController.assignPlanToClient
);

module.exports = router;
