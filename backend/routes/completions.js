const express = require('express');
const {
  getCompletions,
  getCompletion,
  completeTask,
  updateCompletion,
  deleteCompletion,
  getCompletionsByWeek,
  getUserPoints
} = require('../controllers/completionController');
const { protect, householdMember } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

// Validation rules
const completeTaskValidation = [
  body('task')
    .isMongoId()
    .withMessage('Invalid task ID'),
  body('scheduledDate')
    .optional()
    .isISO8601()
    .withMessage('Scheduled date must be a valid date'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('quality')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Quality must be between 1 and 5'),
  body('timeSpent')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Time spent must be between 1 and 1440 minutes'),
  body('photos')
    .optional()
    .isArray()
    .withMessage('Photos must be an array'),
  body('photos.*')
    .optional()
    .isURL()
    .withMessage('Each photo must be a valid URL')
];

const updateCompletionValidation = [
  param('id').isMongoId().withMessage('Invalid completion ID'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('quality')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Quality must be between 1 and 5'),
  body('timeSpent')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Time spent must be between 1 and 1440 minutes'),
  body('photos')
    .optional()
    .isArray()
    .withMessage('Photos must be an array'),
  body('photos.*')
    .optional()
    .isURL()
    .withMessage('Each photo must be a valid URL')
];

const completionIdValidation = [
  param('id').isMongoId().withMessage('Invalid completion ID')
];

const householdIdValidation = [
  param('householdId').isMongoId().withMessage('Invalid household ID')
];

const weekValidation = [
  query('year')
    .optional()
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  query('week')
    .optional()
    .isInt({ min: 1, max: 53 })
    .withMessage('Week must be between 1 and 53')
];

const userPointsValidation = [
  param('userId').isMongoId().withMessage('Invalid user ID'),
  query('year')
    .optional()
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  query('week')
    .optional()
    .isInt({ min: 1, max: 53 })
    .withMessage('Week must be between 1 and 53'),
  query('month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12')
];

// Routes

// @route   GET /api/households/:householdId/completions
// @desc    Get task completions for household
// @access  Private (Household members only)
router.get('/', protect, householdIdValidation, validate, householdMember, getCompletions);

// @route   POST /api/households/:householdId/completions
// @desc    Complete a task
// @access  Private (Household members only)
router.post('/', protect, householdIdValidation, completeTaskValidation, validate, householdMember, completeTask);

// @route   GET /api/households/:householdId/completions/week
// @desc    Get completions by week
// @access  Private (Household members only)
router.get('/week', protect, householdIdValidation, weekValidation, validate, householdMember, getCompletionsByWeek);

// @route   GET /api/households/:householdId/completions/users/:userId/points
// @desc    Get user points
// @access  Private (Household members only)
router.get('/users/:userId/points', protect, householdIdValidation, userPointsValidation, validate, householdMember, getUserPoints);

// @route   GET /api/completions/:id
// @desc    Get single completion
// @access  Private (Household members only)
router.get('/:id', protect, completionIdValidation, validate, getCompletion);

// @route   PUT /api/completions/:id
// @desc    Update completion
// @access  Private (Completion owner or household admin)
router.put('/:id', protect, updateCompletionValidation, validate, updateCompletion);

// @route   DELETE /api/completions/:id
// @desc    Delete completion
// @access  Private (Completion owner or household admin)
router.delete('/:id', protect, completionIdValidation, validate, deleteCompletion);

module.exports = router;