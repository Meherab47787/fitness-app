const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const exerciseController = require('../controllers/exerciseController');

const router = express.Router();

// Get all exercises (public)
router.get(
  '/',
  optionalAuth,
  validate([
    query('search').optional().trim(),
    query('muscleGroup').optional().trim(),
    query('equipment').optional().trim(),
    query('difficulty').optional().trim(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ]),
  exerciseController.getExercises
);

// Get muscle groups for filtering
router.get('/muscle-groups', exerciseController.getMuscleGroups);

// Get single exercise
router.get(
  '/:id',
  optionalAuth,
  validate([param('id').isUUID()]),
  exerciseController.getExercise
);

// Create exercise (trainer/admin only)
router.post(
  '/',
  authenticate,
  authorize('TRAINER', 'ADMIN'),
  validate([
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Exercise name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Exercise name must be between 2 and 100 characters'),
    body('description').optional().trim(),
    body('muscleGroup')
      .optional()
      .trim()
      .isIn(['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core', 'Cardio', ''])
      .withMessage('Please select a valid muscle group'),
    body('equipment').optional().trim(),
    body('difficulty')
      .optional()
      .isIn(['Beginner', 'Intermediate', 'Advanced', ''])
      .withMessage('Difficulty must be Beginner, Intermediate, or Advanced'),
    body('imageUrl')
      .optional()
      .custom((value) => {
        if (!value || value === '') return true;
        // Allow relative paths for uploaded images
        if (value.startsWith('/uploads/')) return true;
        // Validate URL format
        try {
          new URL(value);
          return true;
        } catch {
          throw new Error('Please provide a valid image URL');
        }
      }),
    body('videoUrl').optional().trim(),
    body('instructions').optional().trim(),
  ]),
  exerciseController.createExercise
);

// Update exercise
router.put(
  '/:id',
  authenticate,
  authorize('TRAINER', 'ADMIN'),
  validate([
    param('id').isUUID().withMessage('Invalid exercise ID'),
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Exercise name cannot be empty')
      .isLength({ min: 2, max: 100 })
      .withMessage('Exercise name must be between 2 and 100 characters'),
    body('description').optional().trim(),
    body('muscleGroup')
      .optional()
      .trim()
      .isIn(['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core', 'Cardio', ''])
      .withMessage('Please select a valid muscle group'),
    body('equipment').optional().trim(),
    body('difficulty')
      .optional()
      .isIn(['Beginner', 'Intermediate', 'Advanced', ''])
      .withMessage('Difficulty must be Beginner, Intermediate, or Advanced'),
    body('imageUrl').optional(),
    body('videoUrl').optional(),
    body('instructions').optional(),
  ]),
  exerciseController.updateExercise
);

// Delete exercise
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate([param('id').isUUID()]),
  exerciseController.deleteExercise
);

// Add comment to exercise
router.post(
  '/:id/comments',
  authenticate,
  validate([
    param('id').isUUID(),
    body('content').trim().notEmpty().withMessage('Comment content required'),
  ]),
  exerciseController.addComment
);

// Delete comment
router.delete(
  '/:id/comments/:commentId',
  authenticate,
  validate([param('id').isUUID(), param('commentId').isUUID()]),
  exerciseController.deleteComment
);

module.exports = router;
