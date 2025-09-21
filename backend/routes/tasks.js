const express = require('express');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getTasksForCalendar,
  rescheduleTask,
  getTaskStats
} = require('../controllers/taskController');
const { protect, householdMember, householdAdmin } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

// Validation rules
const createTaskValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Task title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('points')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Points must be between 1 and 100'),
  body('assignedTo')
    .optional()
    .isMongoId()
    .withMessage('Invalid assigned user ID'),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('room')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Room cannot exceed 50 characters'),
  body('emoji')
    .optional()
    .trim()
    .isLength({ max: 10 })
    .withMessage('Emoji cannot exceed 10 characters'),
  body('estimatedDuration')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Estimated duration must be between 1 and 1440 minutes'),
  body('automation.enabled')
    .optional()
    .isBoolean()
    .withMessage('Automation enabled must be a boolean'),
  body('automation.interval')
    .optional()
    .isIn(['daily', 'weekly', 'monthly'])
    .withMessage('Automation interval must be daily, weekly, or monthly'),
  body('automation.intervalValue')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Interval value must be between 1 and 365'),
  body('automation.assignmentType')
    .optional()
    .isIn(['fixed', 'rotate', 'random'])
    .withMessage('Assignment type must be fixed, rotate, or random'),
  body('automation.rotationOrder')
    .optional()
    .isArray()
    .withMessage('Rotation order must be an array'),
  body('automation.rotationOrder.*')
    .optional()
    .isMongoId()
    .withMessage('Invalid user ID in rotation order')
];

const updateTaskValidation = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Task title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('points')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Points must be between 1 and 100'),
  body('assignedTo')
    .optional()
    .isMongoId()
    .withMessage('Invalid assigned user ID'),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('status')
    .optional()
    .isIn(['pending', 'in_progress', 'completed', 'cancelled'])
    .withMessage('Status must be pending, in_progress, completed, or cancelled'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('room')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Room cannot exceed 50 characters'),
  body('emoji')
    .optional()
    .trim()
    .isLength({ max: 10 })
    .withMessage('Emoji cannot exceed 10 characters'),
  body('estimatedDuration')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Estimated duration must be between 1 and 1440 minutes'),
  body('automation.enabled')
    .optional()
    .isBoolean()
    .withMessage('Automation enabled must be a boolean'),
  body('automation.interval')
    .optional()
    .isIn(['daily', 'weekly', 'monthly'])
    .withMessage('Automation interval must be daily, weekly, or monthly'),
  body('automation.intervalValue')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Interval value must be between 1 and 365'),
  body('automation.assignmentType')
    .optional()
    .isIn(['fixed', 'rotate', 'random'])
    .withMessage('Assignment type must be fixed, rotate, or random'),
  body('automation.rotationOrder')
    .optional()
    .isArray()
    .withMessage('Rotation order must be an array'),
  body('automation.rotationOrder.*')
    .optional()
    .isMongoId()
    .withMessage('Invalid user ID in rotation order')
];

const rescheduleTaskValidation = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('newDueDate')
    .isISO8601()
    .withMessage('New due date must be a valid date'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters')
];

const taskIdValidation = [
  param('id').isMongoId().withMessage('Invalid task ID')
];

const householdIdValidation = [
  param('householdId').isMongoId().withMessage('Invalid household ID')
];

// Routes

// @route   GET /api/households/:householdId/tasks
// @desc    Get tasks for household
// @access  Private (Household members only)
router.get('/', protect, householdIdValidation, validate, householdMember, getTasks);

// @route   POST /api/households/:householdId/tasks
// @desc    Create new task
// @access  Private (Household members only)
router.post('/', protect, householdIdValidation, createTaskValidation, validate, householdMember, createTask);

// @route   GET /api/households/:householdId/tasks/calendar
// @desc    Get tasks for calendar view
// @access  Private (Household members only)
router.get('/calendar', protect, householdIdValidation, validate, householdMember, getTasksForCalendar);

// @route   GET /api/households/:householdId/tasks/stats
// @desc    Get task statistics
// @access  Private (Household members only)
router.get('/stats', protect, householdIdValidation, validate, householdMember, getTaskStats);

// @route   GET /api/tasks/:id
// @desc    Get single task
// @access  Private (Household members only)
router.get('/:id', protect, taskIdValidation, validate, getTask);

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private (Household members only)
router.put('/:id', protect, updateTaskValidation, validate, updateTask);

// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private (Owner/Admin only)
router.delete('/:id', protect, taskIdValidation, validate, deleteTask);

// @route   POST /api/tasks/:id/reschedule
// @desc    Reschedule task
// @access  Private (Household members only)
router.post('/:id/reschedule', protect, rescheduleTaskValidation, validate, rescheduleTask);

module.exports = router;