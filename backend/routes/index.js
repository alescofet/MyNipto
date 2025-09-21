const express = require('express');
const authRoutes = require('./auth');
const householdRoutes = require('./households');
const taskRoutes = require('./tasks');
const completionRoutes = require('./completions');
const rewardRoutes = require('./rewards');

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/households', householdRoutes);

// Nested routes for household-specific resources
router.use('/households/:householdId/tasks', taskRoutes);
router.use('/households/:householdId/completions', completionRoutes);
router.use('/households/:householdId/rewards', rewardRoutes);

// Direct routes for resources that can be accessed by ID
router.use('/tasks', taskRoutes);
router.use('/completions', completionRoutes);
router.use('/rewards', rewardRoutes);

module.exports = router;