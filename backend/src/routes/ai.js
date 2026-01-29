const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const aiController = require('../controllers/aiController');

const router = express.Router();

router.use(authenticate);

// Generate AI training plan
router.post(
  '/generate-plan',
  validate([
    body('goal').trim().notEmpty().withMessage('Training goal required'),
    body('fitnessLevel')
      .isIn(['Beginner', 'Intermediate', 'Advanced'])
      .withMessage('Valid fitness level required'),
    body('daysPerWeek')
      .isInt({ min: 1, max: 7 })
      .withMessage('Days per week must be between 1 and 7'),
    body('duration')
      .isInt({ min: 1, max: 52 })
      .withMessage('Duration must be between 1 and 52 weeks'),
    body('equipment').optional().trim(),
    body('restrictions').optional().trim(),
    body('clientId').optional().isUUID(),
  ]),
  aiController.generateTrainingPlan
);

// Get exercise recommendations
router.post(
  '/recommend-exercises',
  validate([
    body('muscleGroup').optional().trim(),
    body('equipment').optional().trim(),
    body('goal').optional().trim(),
    body('currentExercises').optional().isArray(),
  ]),
  aiController.getExerciseRecommendations
);

// Chat with AI trainer
router.post(
  '/chat',
  validate([
    body('message').trim().notEmpty().withMessage('Message required'),
    body('conversationHistory').optional().isArray(),
  ]),
  aiController.chatWithAI
);

module.exports = router;
