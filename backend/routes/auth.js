const express = require('express');
const {
  register,
  login,
  getMe,
  updateDetails,
  updatePassword,
  logout,
  joinHousehold
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { userSchemas, householdSchemas } = require('../validation/schemas');

const router = express.Router();

// Public routes
router.post('/register', validate(userSchemas.register), register);
router.post('/login', validate(userSchemas.login), login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/updatedetails', protect, validate(userSchemas.updateProfile), updateDetails);
router.put('/updatepassword', protect, validate(userSchemas.changePassword), updatePassword);
router.post('/logout', protect, logout);
router.post('/join-household', protect, validate(householdSchemas.join), joinHousehold);

module.exports = router;