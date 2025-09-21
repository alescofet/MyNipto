const express = require('express');
const {
  getRewards,
  getReward,
  createReward,
  claimReward,
  updateReward,
  deleteReward,
  getRewardStats,
  checkWeeklyRewards
} = require('../controllers/rewardController');
const { protect, householdMember, householdAdmin, householdOwner } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

// Validation rules
const createRewardValidation = [
  body('winner')
    .isMongoId()
    .withMessage('Invalid winner user ID'),
  body('loser')
    .isMongoId()
    .withMessage('Invalid loser user ID'),
  body('pointDifference')
    .isInt({ min: 1, max: 1000 })
    .withMessage('Point difference must be between 1 and 1000'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be an object')
];

const updateRewardValidation = [
  param('id').isMongoId().withMessage('Invalid reward ID'),
  body('status')
    .optional()
    .isIn(['pending', 'claimed', 'expired', 'cancelled'])
    .withMessage('Status must be pending, claimed, expired, or cancelled'),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be an object')
];

const checkWeeklyRewardsValidation = [
  body('year')
    .optional()
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  body('week')
    .optional()
    .isInt({ min: 1, max: 53 })
    .withMessage('Week must be between 1 and 53')
];

const rewardIdValidation = [
  param('id').isMongoId().withMessage('Invalid reward ID')
];

const householdIdValidation = [
  param('householdId').isMongoId().withMessage('Invalid household ID')
];

const rewardStatsValidation = [
  query('period')
    .optional()
    .isIn(['week', 'month', 'year'])
    .withMessage('Period must be week, month, or year')
];

// Routes

// @route   GET /api/households/:householdId/rewards
// @desc    Get rewards for household
// @access  Private (Household members only)
router.get('/', protect, householdIdValidation, validate, householdMember, getRewards);

// @route   POST /api/households/:householdId/rewards
// @desc    Create manual reward
// @access  Private (Owner/Admin only)
router.post('/', protect, householdIdValidation, createRewardValidation, validate, householdAdmin, createReward);

// @route   GET /api/households/:householdId/rewards/stats
// @desc    Get reward statistics
// @access  Private (Household members only)
router.get('/stats', protect, householdIdValidation, rewardStatsValidation, validate, householdMember, getRewardStats);

// @route   POST /api/households/:householdId/rewards/check-weekly
// @desc    Check and create weekly rewards
// @access  Private (Owner/Admin only)
router.post('/check-weekly', protect, householdIdValidation, checkWeeklyRewardsValidation, validate, householdAdmin, checkWeeklyRewards);

// @route   GET /api/rewards/:id
// @desc    Get single reward
// @access  Private (Household members only)
router.get('/:id', protect, rewardIdValidation, validate, getReward);

// @route   POST /api/rewards/:id/claim
// @desc    Claim reward
// @access  Private (Winner only)
router.post('/:id/claim', protect, rewardIdValidation, validate, claimReward);

// @route   PUT /api/rewards/:id
// @desc    Update reward status
// @access  Private (Owner/Admin only)
router.put('/:id', protect, updateRewardValidation, validate, updateReward);

// @route   DELETE /api/rewards/:id
// @desc    Delete reward
// @access  Private (Owner only)
router.delete('/:id', protect, rewardIdValidation, validate, deleteReward);

module.exports = router;