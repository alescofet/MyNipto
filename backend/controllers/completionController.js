const TaskCompletion = require('../models/TaskCompletion');
const Task = require('../models/Task');
const Household = require('../models/Household');
const User = require('../models/User');
const Reward = require('../models/Reward');

// @desc    Get task completions for household
// @route   GET /api/households/:householdId/completions
// @access  Private
const getCompletions = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { 
      week, 
      year, 
      user, 
      status, 
      startDate, 
      endDate,
      page = 1,
      limit = 20
    } = req.query;

    // Check household access
    const household = await Household.findById(householdId);
    if (!household || !household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    // Build filter
    const filter = { household: householdId };
    
    if (week && year) {
      filter.weekNumber = parseInt(week);
      filter.year = parseInt(year);
    }
    
    if (user) filter.completedBy = user;
    if (status) filter.status = status;
    
    if (startDate && endDate) {
      filter.scheduledDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const completions = await TaskCompletion.find(filter)
      .populate('task', 'title emoji room points')
      .populate('completedBy', 'username avatar')
      .sort({ scheduledDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await TaskCompletion.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: completions.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: { completions }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single completion
// @route   GET /api/completions/:id
// @access  Private
const getCompletion = async (req, res, next) => {
  try {
    const completion = await TaskCompletion.findById(req.params.id)
      .populate('task', 'title description emoji room points')
      .populate('completedBy', 'username avatar')
      .populate('household', 'name');

    if (!completion) {
      return res.status(404).json({
        success: false,
        error: { message: 'Finalización de tarea no encontrada' }
      });
    }

    // Check household access
    const household = await Household.findById(completion.household._id);
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    res.status(200).json({
      success: true,
      data: { completion }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Complete a task
// @route   POST /api/tasks/:taskId/complete
// @access  Private
const completeTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { 
      scheduledDate, 
      quality = 5, 
      notes, 
      timeSpent, 
      photos 
    } = req.body;

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Tarea no encontrada' }
      });
    }

    // Check household access
    const household = await Household.findById(task.household);
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    const completionDate = scheduledDate ? new Date(scheduledDate) : new Date();
    
    // Check if completion already exists for this date
    const existingCompletion = await TaskCompletion.findOne({
      task: taskId,
      scheduledDate: {
        $gte: new Date(completionDate.getFullYear(), completionDate.getMonth(), completionDate.getDate()),
        $lt: new Date(completionDate.getFullYear(), completionDate.getMonth(), completionDate.getDate() + 1)
      }
    });

    if (existingCompletion) {
      return res.status(400).json({
        success: false,
        error: { message: 'Tarea ya completada para esta fecha' }
      });
    }

    // Calculate points based on quality and task points
    const basePoints = task.points;
    const qualityMultiplier = quality / 5; // Quality is 1-5, so this gives 0.2-1.0 multiplier
    const pointsEarned = Math.round(basePoints * qualityMultiplier);

    // Create completion
    const completion = await TaskCompletion.create({
      task: taskId,
      household: task.household,
      completedBy: req.user._id,
      scheduledDate: completionDate,
      completedAt: new Date(),
      pointsEarned,
      quality,
      notes,
      timeSpent,
      photos: photos || [],
      status: 'completed'
    });

    // Update user total points
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalPoints: pointsEarned }
    });

    // If task is automated and has rotation, advance to next user
    if (task.assignment.type === 'rotation' && task.assignment.rotationOrder.length > 0) {
      const nextAssignedUser = task.getNextAssignedUser();
      task.assignment.assignedTo = nextAssignedUser;
      task.advanceRotation();
      await task.save();
    }

    // Update next due date for automated tasks
    if (task.automation.isAutomated) {
      task.automation.nextDueDate = task.calculateNextDueDate();
      task.automation.lastGenerated = new Date();
      await task.save();
    }

    // Check for automatic rewards
    await checkAndCreateRewards(task.household, completion.weekNumber, completion.year);

    await completion.populate([
      { path: 'task', select: 'title emoji room points' },
      { path: 'completedBy', select: 'username avatar' }
    ]);

    res.status(201).json({
      success: true,
      data: { completion }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update completion
// @route   PUT /api/completions/:id
// @access  Private
const updateCompletion = async (req, res, next) => {
  try {
    let completion = await TaskCompletion.findById(req.params.id);

    if (!completion) {
      return res.status(404).json({
        success: false,
        error: { message: 'Finalización de tarea no encontrada' }
      });
    }

    // Check household access
    const household = await Household.findById(completion.household);
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    // Check if user can modify (only completed by user or admin/owner)
    const userRole = household.getMemberRole(req.user._id);
    const isCompleter = completion.completedBy.toString() === req.user._id.toString();
    
    if (!isCompleter && userRole !== 'owner' && userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Solo quien completó la tarea, el propietario o administrador pueden modificar las finalizaciones' }
      });
    }

    // Check if week is locked (previous weeks cannot be modified)
    const isLocked = await TaskCompletion.isWeekLocked(completion.weekNumber, completion.year);
    if (isLocked) {
      return res.status(400).json({
        success: false,
        error: { message: 'No se pueden modificar finalizaciones de semanas anteriores' }
      });
    }

    const { quality, notes, timeSpent, photos } = req.body;
    const updateFields = {};
    
    // Track modifications
    const modifications = [];
    
    if (quality !== undefined && quality !== completion.quality) {
      // Recalculate points if quality changed
      const task = await Task.findById(completion.task);
      const basePoints = task.points;
      const qualityMultiplier = quality / 5;
      const newPointsEarned = Math.round(basePoints * qualityMultiplier);
      const pointsDifference = newPointsEarned - completion.pointsEarned;
      
      updateFields.quality = quality;
      updateFields.pointsEarned = newPointsEarned;
      
      // Update user total points
      await User.findByIdAndUpdate(completion.completedBy, {
        $inc: { totalPoints: pointsDifference }
      });
      
      modifications.push({
        field: 'quality',
        oldValue: completion.quality,
        newValue: quality,
        modifiedBy: req.user._id,
        modifiedAt: new Date()
      });
      
      modifications.push({
        field: 'pointsEarned',
        oldValue: completion.pointsEarned,
        newValue: newPointsEarned,
        modifiedBy: req.user._id,
        modifiedAt: new Date()
      });
    }
    
    if (notes !== undefined && notes !== completion.notes) {
      modifications.push({
        field: 'notes',
        oldValue: completion.notes,
        newValue: notes,
        modifiedBy: req.user._id,
        modifiedAt: new Date()
      });
      updateFields.notes = notes;
    }
    
    if (timeSpent !== undefined && timeSpent !== completion.timeSpent) {
      modifications.push({
        field: 'timeSpent',
        oldValue: completion.timeSpent,
        newValue: timeSpent,
        modifiedBy: req.user._id,
        modifiedAt: new Date()
      });
      updateFields.timeSpent = timeSpent;
    }
    
    if (photos !== undefined) {
      modifications.push({
        field: 'photos',
        oldValue: completion.photos,
        newValue: photos,
        modifiedBy: req.user._id,
        modifiedAt: new Date()
      });
      updateFields.photos = photos;
    }

    if (modifications.length > 0) {
      updateFields.hasModifications = true;
      updateFields.$push = { modificationHistory: { $each: modifications } };
    }

    completion = await TaskCompletion.findByIdAndUpdate(
      req.params.id,
      updateFields,
      {
        new: true,
        runValidators: true
      }
    ).populate([
      { path: 'task', select: 'title emoji room points' },
      { path: 'completedBy', select: 'username avatar' }
    ]);

    res.status(200).json({
      success: true,
      data: { completion }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete completion
// @route   DELETE /api/completions/:id
// @access  Private
const deleteCompletion = async (req, res, next) => {
  try {
    const completion = await TaskCompletion.findById(req.params.id);

    if (!completion) {
      return res.status(404).json({
        success: false,
        error: { message: 'Finalización de tarea no encontrada' }
      });
    }

    // Check household access
    const household = await Household.findById(completion.household);
    const userRole = household.getMemberRole(req.user._id);
    const isCompleter = completion.completedBy.toString() === req.user._id.toString();
    
    if (!isCompleter && userRole !== 'owner' && userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Solo quien completó la tarea, el propietario o administrador pueden eliminar las finalizaciones' }
      });
    }

    // Check if week is locked
    const isLocked = await TaskCompletion.isWeekLocked(completion.weekNumber, completion.year);
    if (isLocked) {
      return res.status(400).json({
        success: false,
        error: { message: 'No se pueden eliminar finalizaciones de semanas anteriores' }
      });
    }

    // Subtract points from user
    await User.findByIdAndUpdate(completion.completedBy, {
      $inc: { totalPoints: -completion.pointsEarned }
    });

    await TaskCompletion.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: { message: 'Finalización de tarea eliminada exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get completions by week
// @route   GET /api/households/:householdId/completions/week/:year/:week
// @access  Private
const getCompletionsByWeek = async (req, res, next) => {
  try {
    const { householdId, year, week } = req.params;

    // Check household access
    const household = await Household.findById(householdId);
    if (!household || !household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    const completions = await TaskCompletion.getCompletionsByWeek(
      householdId, 
      parseInt(year), 
      parseInt(week)
    );

    const isLocked = await TaskCompletion.isWeekLocked(parseInt(week), parseInt(year));

    res.status(200).json({
      success: true,
      data: {
        completions,
        week: parseInt(week),
        year: parseInt(year),
        isLocked
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user points for period
// @route   GET /api/households/:householdId/completions/points/:userId
// @access  Private
const getUserPoints = async (req, res, next) => {
  try {
    const { householdId, userId } = req.params;
    const { period = 'week', year, week } = req.query;

    // Check household access
    const household = await Household.findById(householdId);
    if (!household || !household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    let points;
    
    if (period === 'week' && year && week) {
      points = await TaskCompletion.getUserPointsByWeek(
        userId, 
        householdId, 
        parseInt(year), 
        parseInt(week)
      );
    } else {
      // Get total points for user in household
      const result = await TaskCompletion.aggregate([
        {
          $match: {
            household: household._id,
            completedBy: userId,
            status: 'completed'
          }
        },
        {
          $group: {
            _id: null,
            totalPoints: { $sum: '$pointsEarned' },
            totalTasks: { $sum: 1 },
            avgQuality: { $avg: '$quality' }
          }
        }
      ]);
      
      points = result[0] || { totalPoints: 0, totalTasks: 0, avgQuality: 0 };
    }

    res.status(200).json({
      success: true,
      data: { points }
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to check and create automatic rewards
const checkAndCreateRewards = async (householdId, weekNumber, year) => {
  try {
    // Check if rewards already exist for this week
    const existingReward = await Reward.findOne({
      household: householdId,
      'period.week': weekNumber,
      'period.year': year,
      type: 'automatic'
    });

    if (existingReward) {
      return; // Rewards already created for this week
    }

    // Get all user points for this week
    const userPoints = await TaskCompletion.aggregate([
      {
        $match: {
          household: householdId,
          weekNumber,
          year,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$completedBy',
          totalPoints: { $sum: '$pointsEarned' }
        }
      },
      {
        $sort: { totalPoints: -1 }
      }
    ]);

    if (userPoints.length < 2) {
      return; // Need at least 2 users to create rewards
    }

    const winner = userPoints[0];
    const loser = userPoints[userPoints.length - 1];
    const pointDifference = winner.totalPoints - loser.totalPoints;

    // Create reward if difference is >= 30 points
    if (pointDifference >= 30) {
      await Reward.createWeeklyReward(
        householdId,
        winner._id,
        loser._id,
        pointDifference,
        weekNumber,
        year
      );
    }
  } catch (error) {
    console.error('Error checking/creating rewards:', error);
  }
};

module.exports = {
  getCompletions,
  getCompletion,
  completeTask,
  updateCompletion,
  deleteCompletion,
  getCompletionsByWeek,
  getUserPoints
};