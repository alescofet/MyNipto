const Reward = require('../models/Reward');
const Household = require('../models/Household');
const TaskCompletion = require('../models/TaskCompletion');
const User = require('../models/User');

// @desc    Get rewards for household
// @route   GET /api/households/:householdId/rewards
// @access  Private
const getRewards = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { 
      status, 
      type, 
      winner, 
      loser, 
      year, 
      week,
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
    
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (winner) filter.winner = winner;
    if (loser) filter.loser = loser;
    
    if (year && week) {
      filter['period.year'] = parseInt(year);
      filter['period.week'] = parseInt(week);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const rewards = await Reward.find(filter)
      .populate('winner', 'username avatar')
      .populate('loser', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Reward.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: rewards.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: { rewards }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single reward
// @route   GET /api/rewards/:id
// @access  Private
const getReward = async (req, res, next) => {
  try {
    const reward = await Reward.findById(req.params.id)
      .populate('winner', 'username avatar')
      .populate('loser', 'username avatar')
      .populate('household', 'name');

    if (!reward) {
      return res.status(404).json({
        success: false,
        error: { message: 'Recompensa no encontrada' }
      });
    }

    // Check household access
    const household = await Household.findById(reward.household._id);
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    res.status(200).json({
      success: true,
      data: { reward }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create manual reward
// @route   POST /api/households/:householdId/rewards
// @access  Private (Owner/Admin only)
const createReward = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { 
      winner, 
      loser, 
      pointDifference, 
      description, 
      metadata 
    } = req.body;

    // Validation
    if (!winner || !loser || !pointDifference) {
      return res.status(400).json({
        success: false,
        error: { message: 'Ganador, perdedor y diferencia de puntos son requeridos' }
      });
    }

    // Check household access and permissions
    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    const userRole = household.getMemberRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    // Verify winner and loser are household members
    if (!household.isMember(winner) || !household.isMember(loser)) {
      return res.status(400).json({
        success: false,
        error: { message: 'El ganador y perdedor deben ser miembros del hogar' }
      });
    }

    if (winner === loser) {
      return res.status(400).json({
        success: false,
        error: { message: 'El ganador y perdedor no pueden ser la misma persona' }
      });
    }

    // Create manual reward
    const reward = await Reward.create({
      household: householdId,
      winner,
      loser,
      type: 'manual',
      pointDifference,
      status: 'pending',
      metadata: {
        description: description || 'Recompensa manual creada por administrador',
        createdBy: req.user._id,
        ...metadata
      }
    });

    await reward.populate([
      { path: 'winner', select: 'username avatar' },
      { path: 'loser', select: 'username avatar' }
    ]);

    res.status(201).json({
      success: true,
      data: { reward }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Claim reward
// @route   POST /api/rewards/:id/claim
// @access  Private
const claimReward = async (req, res, next) => {
  try {
    const reward = await Reward.findById(req.params.id);

    if (!reward) {
      return res.status(404).json({
        success: false,
        error: { message: 'Recompensa no encontrada' }
      });
    }

    // Check if user is the winner
    if (reward.winner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: { message: 'Solo el ganador puede reclamar esta recompensa' }
      });
    }

    // Check if reward is already claimed or expired
    if (reward.status === 'claimed') {
      return res.status(400).json({
        success: false,
        error: { message: 'La recompensa ya ha sido reclamada' }
      });
    }

    if (reward.status === 'expired') {
      return res.status(400).json({
        success: false,
        error: { message: 'La recompensa ha expirado' }
      });
    }

    // Claim the reward
    const claimedReward = await reward.claim();

    await claimedReward.populate([
      { path: 'winner', select: 'username avatar' },
      { path: 'loser', select: 'username avatar' }
    ]);

    res.status(200).json({
      success: true,
      data: { reward: claimedReward }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update reward status
// @route   PUT /api/rewards/:id
// @access  Private (Owner/Admin only)
const updateReward = async (req, res, next) => {
  try {
    let reward = await Reward.findById(req.params.id);

    if (!reward) {
      return res.status(404).json({
        success: false,
        error: { message: 'Recompensa no encontrada' }
      });
    }

    // Check household access and permissions
    const household = await Household.findById(reward.household);
    const userRole = household.getMemberRole(req.user._id);
    
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    const { status, metadata } = req.body;
    const updateFields = {};
    
    if (status && ['pending', 'claimed', 'expired', 'cancelled'].includes(status)) {
      updateFields.status = status;
      
      if (status === 'claimed') {
        updateFields.claimedAt = new Date();
      }
    }
    
    if (metadata) {
      updateFields.metadata = { ...reward.metadata, ...metadata };
    }

    reward = await Reward.findByIdAndUpdate(
      req.params.id,
      updateFields,
      {
        new: true,
        runValidators: true
      }
    ).populate([
      { path: 'winner', select: 'username avatar' },
      { path: 'loser', select: 'username avatar' }
    ]);

    res.status(200).json({
      success: true,
      data: { reward }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete reward
// @route   DELETE /api/rewards/:id
// @access  Private (Owner only)
const deleteReward = async (req, res, next) => {
  try {
    const reward = await Reward.findById(req.params.id);

    if (!reward) {
      return res.status(404).json({
        success: false,
        error: { message: 'Recompensa no encontrada' }
      });
    }

    // Check household access and permissions (owner only)
    const household = await Household.findById(reward.household);
    
    if (household.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario' }
      });
    }

    // Cannot delete claimed rewards
    if (reward.status === 'claimed') {
      return res.status(400).json({
        success: false,
        error: { message: 'No se pueden eliminar recompensas reclamadas' }
      });
    }

    await Reward.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: { message: 'Recompensa eliminada exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reward statistics
// @route   GET /api/households/:householdId/rewards/stats
// @access  Private
const getRewardStats = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { period = 'month' } = req.query;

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
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get reward statistics
    const stats = await Reward.aggregate([
      {
        $match: {
          household: household._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalRewards: { $sum: 1 },
          claimedRewards: {
            $sum: { $cond: [{ $eq: ['$status', 'claimed'] }, 1, 0] }
          },
          pendingRewards: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          expiredRewards: {
            $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] }
          },
          avgPointDifference: { $avg: '$pointDifference' },
          maxPointDifference: { $max: '$pointDifference' }
        }
      }
    ]);

    // Get winner/loser statistics
    const winnerStats = await Reward.aggregate([
      {
        $match: {
          household: household._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$winner',
          totalWins: { $sum: 1 },
          claimedWins: {
            $sum: { $cond: [{ $eq: ['$status', 'claimed'] }, 1, 0] }
          }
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
          totalWins: 1,
          claimedWins: 1
        }
      },
      {
        $sort: { totalWins: -1 }
      }
    ]);

    const loserStats = await Reward.aggregate([
      {
        $match: {
          household: household._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$loser',
          totalLosses: { $sum: 1 }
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
          totalLosses: 1
        }
      },
      {
        $sort: { totalLosses: -1 }
      }
    ]);

    const overallStats = stats[0] || {
      totalRewards: 0,
      claimedRewards: 0,
      pendingRewards: 0,
      expiredRewards: 0,
      avgPointDifference: 0,
      maxPointDifference: 0
    };

    res.status(200).json({
      success: true,
      data: {
        period,
        overallStats,
        winnerStats,
        loserStats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check and create weekly rewards
// @route   POST /api/households/:householdId/rewards/check-weekly
// @access  Private (Owner/Admin only)
const checkWeeklyRewards = async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { year, week } = req.body;

    // Check household access and permissions
    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    const userRole = household.getMemberRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    const currentYear = year || new Date().getFullYear();
    const currentWeek = week || getWeekNumber(new Date());

    // Check if rewards already exist
    const existingReward = await Reward.checkWeeklyRewards(householdId, currentWeek, currentYear);
    
    if (existingReward) {
      return res.status(200).json({
        success: true,
        data: {
          message: 'Las recompensas semanales ya existen',
          reward: existingReward
        }
      });
    }

    // Get user points for the week
    const userPoints = await TaskCompletion.aggregate([
      {
        $match: {
          household: household._id,
          weekNumber: currentWeek,
          year: currentYear,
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
      return res.status(200).json({
        success: true,
        data: {
          message: 'No hay suficientes usuarios con puntos para crear recompensas',
          userPoints
        }
      });
    }

    const winner = userPoints[0];
    const loser = userPoints[userPoints.length - 1];
    const pointDifference = winner.totalPoints - loser.totalPoints;

    if (pointDifference < 30) {
      return res.status(200).json({
        success: true,
        data: {
          message: 'La diferencia de puntos es menor a 30, no se creó recompensa',
          pointDifference,
          userPoints
        }
      });
    }

    // Create the reward
    const reward = await Reward.createWeeklyReward(
      householdId,
      winner._id,
      loser._id,
      pointDifference,
      currentWeek,
      currentYear
    );

    await reward.populate([
      { path: 'winner', select: 'username avatar' },
      { path: 'loser', select: 'username avatar' }
    ]);

    res.status(201).json({
      success: true,
      data: {
        message: 'Recompensa semanal creada exitosamente',
        reward,
        userPoints
      }
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to get week number
const getWeekNumber = (date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
};

module.exports = {
  getRewards,
  getReward,
  createReward,
  claimReward,
  updateReward,
  deleteReward,
  getRewardStats,
  checkWeeklyRewards
};