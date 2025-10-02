const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const Household = require('../models/Household');
const User = require('../models/User');

// @desc    Get all tasks for household
// @route   GET /api/households/:householdId/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { category, emoji, assignedTo, status, isActive } = req.query;

    // Build filter
    const filter = { household: householdId };
    
    if (category) filter.category = category;
    if (emoji) filter.emoji = emoji;
    if (assignedTo) filter['assignment.assignedTo'] = assignedTo;
    if (status) filter.status = status;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const tasks = await Task.find(filter)
      .populate('createdBy', 'username avatar')
      .populate('assignment.assignedTo', 'username avatar')
      .populate('assignment.rotationOrder', 'username avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: { tasks }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('createdBy', 'username avatar')
      .populate('assignment.assignedTo', 'username avatar')
      .populate('assignment.rotationOrder', 'username avatar')
      .populate('household', 'name');

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Tarea no encontrada' }
      });
    }

    // Check if user has access to this household
    const household = await Household.findById(task.household._id);
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    res.status(200).json({
      success: true,
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create task
// @route   POST /api/households/:householdId/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    console.log('🚀 createTask: CONTROLLER STARTED');
    console.log('🔍 createTask: req.params =', req.params);
    console.log('🔍 createTask: req.body =', req.body);
    
    const { householdId } = req.body;
    console.log('🔍 createTask: householdId from body =', householdId);
    const {
      title,
      description,
      emoji,
      category,
      points,
      priority,
      estimatedDuration,
      automation,
      assignment,
      tags
    } = req.body;

    // Get householdId from body or user's default household
    let finalHouseholdId = householdId;
    if (!finalHouseholdId && req.user.households && req.user.households.length > 0) {
      finalHouseholdId = req.user.households[0];
    }

    // Check household access if householdId is provided
    if (finalHouseholdId) {
      console.log('🔍 createTask: Checking household access for householdId:', finalHouseholdId);
      const household = await Household.findById(finalHouseholdId);
      console.log('🔍 createTask: household found =', !!household);
      if (!household || !household.isMember(req.user._id)) {
        console.log('🔍 createTask: Access denied - household not found or user not member');
        return res.status(403).json({
          success: false,
          error: { message: 'Acceso denegado' }
        });
      }
      console.log('🔍 createTask: Household access granted');
    }

    // Create task with flexible data
    const categoryValue = category || 'limpieza';
    console.log('🔍 createTask: category value from request:', category);
    console.log('🔍 createTask: final category value:', categoryValue);
    
    const taskData = {
      title: title || 'Nueva tarea',
      description: description || '',
      household: finalHouseholdId,
      createdBy: req.user._id,
      emoji: emoji || '📋',
      category: categoryValue,
      points: points || 1,
      priority: priority || 'medium',
      estimatedDuration: estimatedDuration || 30,
      tags: tags || []
    };

    console.log('🔍 createTask: taskData before creation:', JSON.stringify(taskData, null, 2));

    // Only add household and createdBy if they exist
    if (finalHouseholdId) taskData.household = finalHouseholdId;
    if (req.user._id) taskData.createdBy = req.user._id;

    // Handle automation
    if (automation && automation.isAutomated) {
      taskData.automation = {
        isAutomated: true,
        interval: automation.interval,
        dayOfWeek: automation.dayOfWeek,
        dayOfMonth: automation.dayOfMonth,
        time: automation.time
      };
    }

    // Handle assignment
    if (assignment) {
      taskData.assignment = {
        type: assignment.type || 'manual',
        assignedTo: assignment.assignedTo,
        rotationOrder: assignment.rotationOrder || [],
        currentRotationIndex: 0
      };
    }

    const task = await Task.create(taskData);

    // Calculate next due date if automated
    if (task.automation.isAutomated) {
      task.automation.nextDueDate = task.calculateNextDueDate();
      await task.save();
    }

    // Populate response
    await task.populate([
      { path: 'createdBy', select: 'username avatar' },
      { path: 'assignment.assignedTo', select: 'username avatar' },
      { path: 'assignment.rotationOrder', select: 'username avatar' }
    ]);

    res.status(201).json({
      success: true,
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);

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

    const {
      title,
      description,
      emoji,
      category,
      points,
      priority,
      estimatedDuration,
      automation,
      assignment,
      tags,
      isActive
    } = req.body;

    const updateFields = {};
    
    if (title !== undefined) updateFields.title = title;
    if (description !== undefined) updateFields.description = description;
    if (emoji !== undefined) updateFields.emoji = emoji;
    if (category !== undefined) updateFields.category = category;
    if (points !== undefined) updateFields.points = points;
    if (priority !== undefined) updateFields.priority = priority;
    if (estimatedDuration !== undefined) updateFields.estimatedDuration = estimatedDuration;
    if (tags !== undefined) updateFields.tags = tags;
    if (isActive !== undefined) updateFields.isActive = isActive;

    // Handle automation updates
    if (automation !== undefined) {
      updateFields.automation = { ...task.automation.toObject(), ...automation };
      
      // Recalculate next due date if automation changed
      if (automation.isAutomated && 
          (automation.interval || automation.dayOfWeek || automation.dayOfMonth || automation.time)) {
        task.automation = updateFields.automation;
        updateFields['automation.nextDueDate'] = task.calculateNextDueDate();
      }
    }

    // Handle assignment updates
    if (assignment !== undefined) {
      updateFields.assignment = { ...task.assignment.toObject(), ...assignment };
    }

    task = await Task.findByIdAndUpdate(
      req.params.id,
      updateFields,
      {
        new: true,
        runValidators: true
      }
    ).populate([
      { path: 'createdBy', select: 'username avatar' },
      { path: 'assignment.assignedTo', select: 'username avatar' },
      { path: 'assignment.rotationOrder', select: 'username avatar' }
    ]);

    res.status(200).json({
      success: true,
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Tarea no encontrada' }
      });
    }

    // Check household access and permissions
    const household = await Household.findById(task.household);
    const userRole = household.getMemberRole(req.user._id);
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!userRole || (!isCreator && userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Solo el creador de la tarea, propietario o administrador pueden eliminar tareas' }
      });
    }

    // Delete related completions
    await TaskCompletion.deleteMany({ task: task._id });

    // Delete task
    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: { message: 'Tarea eliminada exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get tasks for calendar view
// @route   GET /api/households/:householdId/tasks/calendar
// @access  Private
const getTasksForCalendar = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: { message: 'La fecha de inicio y fin son requeridas' }
      });
    }

    // Check household access
    const household = await Household.findById(householdId);
    if (!household || !household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Get automated tasks with due dates in range
    const automatedTasks = await Task.find({
      household: householdId,
      'automation.isAutomated': true,
      'automation.nextDueDate': {
        $gte: start,
        $lte: end
      },
      isActive: true
    }).populate('assignment.assignedTo', 'username avatar');

    // Get task completions in range
    const completions = await TaskCompletion.find({
      household: householdId,
      scheduledDate: {
        $gte: start,
        $lte: end
      }
    }).populate('task', 'title emoji category points')
      .populate('completedBy', 'username avatar');

    res.status(200).json({
      success: true,
      data: {
        automatedTasks,
        completions
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule task
// @route   POST /api/tasks/:id/reschedule
// @access  Private
const rescheduleTask = async (req, res, next) => {
  try {
    const { newDate, reason } = req.body;

    if (!newDate) {
      return res.status(400).json({
        success: false,
        error: { message: 'La nueva fecha es requerida' }
      });
    }

    const task = await Task.findById(req.params.id);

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

    // Create a task completion entry for the rescheduled task
    const completion = await TaskCompletion.create({
      task: task._id,
      household: task.household,
      scheduledDate: new Date(newDate),
      status: 'pending',
      notes: reason || 'Task rescheduled'
    });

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

// @desc    Get task statistics
// @route   GET /api/households/:householdId/tasks/stats
// @access  Private
const getTaskStats = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { period = 'week' } = req.query;

    // Check household access
    const household = await Household.findById(householdId);
    if (!household || !household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    const now = new Date();
    let startDate;

    switch (period) {
      case 'week':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    }

    // Get completion stats
    const completionStats = await TaskCompletion.aggregate([
      {
        $match: {
          household: household._id,
          completedAt: { $gte: startDate },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$completedBy',
          totalTasks: { $sum: 1 },
          totalPoints: { $sum: '$pointsEarned' },
          avgQuality: { $avg: '$quality' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          user: {
            _id: '$user._id',
            username: '$user.username',
            avatar: '$user.avatar'
          },
          totalTasks: 1,
          totalPoints: 1,
          avgQuality: { $round: ['$avgQuality', 1] }
        }
      }
    ]);

    // Get task distribution by room/emoji
    const taskDistribution = await Task.aggregate([
      {
        $match: {
          household: household._id,
          isActive: true
        }
      },
      {
        $group: {
          _id: { room: '$room', emoji: '$emoji' },
          count: { $sum: 1 },
          totalPoints: { $sum: '$points' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        period,
        completionStats,
        taskDistribution
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getTasksForCalendar,
  rescheduleTask,
  getTaskStats
};