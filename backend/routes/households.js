const express = require('express');
const {
  getHouseholds,
  getHousehold,
  createHousehold,
  updateHousehold,
  deleteHousehold,
  getHouseholdMembers,
  updateMemberRole,
  removeMember,
  generateInviteCode
} = require('../controllers/householdController');
const { protect, householdMember, householdAdmin, householdOwner } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const expressValidate = require('../middleware/expressValidate');
const testMiddleware = require('../middleware/testMiddleware');

const router = express.Router();

// Validation rules
const createHouseholdValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Household name must be between 1 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('settings.pointsPerTask')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Points per task must be between 1 and 100'),
  body('settings.allowTaskRescheduling')
    .optional()
    .isBoolean()
    .withMessage('Allow task rescheduling must be a boolean'),
  body('settings.weekStartsOn')
    .optional()
    .isInt({ min: 0, max: 6 })
    .withMessage('Week starts on must be between 0 (Sunday) and 6 (Saturday)'),
  body('settings.timezone')
    .optional()
    .isString()
    .withMessage('Timezone must be a valid string')
];

const updateHouseholdValidation = [
  param('id').isMongoId().withMessage('Invalid household ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Household name must be between 1 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('settings.pointsPerTask')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Points per task must be between 1 and 100'),
  body('settings.allowTaskRescheduling')
    .optional()
    .isBoolean()
    .withMessage('Allow task rescheduling must be a boolean'),
  body('settings.weekStartsOn')
    .optional()
    .isInt({ min: 0, max: 6 })
    .withMessage('Week starts on must be between 0 (Sunday) and 6 (Saturday)'),
  body('settings.timezone')
    .optional()
    .isString()
    .withMessage('Timezone must be a valid string')
];

const updateMemberRoleValidation = [
  param('id').isMongoId().withMessage('Invalid household ID'),
  param('memberId').isMongoId().withMessage('Invalid member ID'),
  body('role')
    .isIn(['member', 'admin'])
    .withMessage('Role must be either member or admin')
];

const householdIdValidation = [
  param('id').isMongoId().withMessage('Invalid household ID')
];

const memberIdValidation = [
  param('id').isMongoId().withMessage('Invalid household ID'),
  param('memberId').isMongoId().withMessage('Invalid member ID')
];

// Routes

// @route   GET /api/households
// @desc    Get all households for current user
// @access  Private
router.get('/', protect, getHouseholds);

// @route   POST /api/households
// @desc    Create new household
// @access  Private
router.post('/', protect, createHouseholdValidation, expressValidate, createHousehold);

// @route   GET /api/households/:id
// @desc    Get single household
// @access  Private (Household members only)
router.get('/:id', protect, householdIdValidation, expressValidate, householdMember, getHousehold);

// @route   PUT /api/households/:id
// @desc    Update household
// @access  Private (Owner/Admin only)
router.put('/:id', protect, updateHouseholdValidation, expressValidate, householdAdmin, updateHousehold);

// @route   DELETE /api/households/:id
// @desc    Delete household
// @access  Private (Owner only)
router.delete('/:id', protect, householdIdValidation, expressValidate, householdOwner, deleteHousehold);

// @route   GET /api/households/:id/members
// @desc    Get household members
// @access  Private (Household members only)
router.get('/:id/members', protect, householdIdValidation, testMiddleware, getHouseholdMembers);

// @route   PUT /api/households/:id/members/:memberId/role
// @desc    Update member role
// @access  Private (Owner only)
router.put('/:id/members/:memberId/role', protect, updateMemberRoleValidation, expressValidate, householdOwner, updateMemberRole);

// @route   DELETE /api/households/:id/members/:memberId
// @desc    Remove member from household
// @access  Private (Owner/Admin only or self)
router.delete('/:id/members/:memberId', protect, memberIdValidation, expressValidate, removeMember);

// @route   POST /api/households/:id/invite
// @desc    Generate invite code
// @access  Private (Owner/Admin only)
router.post('/:id/invite', protect, householdIdValidation, expressValidate, householdAdmin, generateInviteCode);

module.exports = router;