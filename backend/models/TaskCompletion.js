const mongoose = require('mongoose');

const taskCompletionSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true
  },
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  completedAt: {
    type: Date,
    default: Date.now
  },
  pointsEarned: {
    type: Number,
    required: true,
    min: 0
  },
  notes: {
    type: String,
    maxlength: [300, 'Las notas no pueden exceder 300 caracteres']
  },
  quality: {
    type: String,
    enum: ['poor', 'fair', 'good', 'excellent'],
    default: 'good'
  },
  timeSpent: {
    type: Number, // in minutes
    min: 0
  },
  photos: [{
    url: String,
    caption: String
  }],
  isLate: {
    type: Boolean,
    default: false
  },
  weekNumber: {
    type: Number,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  hasModifications: {
    type: Boolean,
    default: false
  },
  modificationHistory: [{
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    modifiedAt: {
      type: Date,
      default: Date.now
    },
    changes: {
      type: mongoose.Schema.Types.Mixed
    },
    reason: String
  }]
}, {
  timestamps: true,
  suppressReservedKeysWarning: true
});

// Calculate week number and year before saving
taskCompletionSchema.pre('save', function(next) {
  if (!this.weekNumber || !this.year) {
    const date = this.scheduledDate || new Date();
    this.weekNumber = getWeekNumber(date);
    this.year = date.getFullYear();
  }
  
  // Check if completion is late
  if (this.scheduledDate && this.completedAt) {
    const scheduledEnd = new Date(this.scheduledDate);
    scheduledEnd.setHours(23, 59, 59, 999);
    this.isLate = this.completedAt > scheduledEnd;
  }
  
  next();
});

// Helper function to calculate week number
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Static method to get completions by week
taskCompletionSchema.statics.getByWeek = function(household, year, weekNumber) {
  return this.find({
    household,
    year,
    weekNumber
  }).populate('task completedBy', 'title emoji points username avatar');
};

// Static method to get user points for a period
taskCompletionSchema.statics.getUserPoints = function(household, userId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        household: mongoose.Types.ObjectId(household),
        completedBy: mongoose.Types.ObjectId(userId),
        completedAt: {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $group: {
        _id: null,
        totalPoints: { $sum: '$pointsEarned' },
        completedTasks: { $sum: 1 }
      }
    }
  ]);
};

// Static method to check if previous week is locked
taskCompletionSchema.statics.isPreviousWeekLocked = function(household) {
  return this.findOne({ household })
    .populate('household', 'settings.lockPreviousWeeks')
    .then(completion => {
      if (!completion || !completion.household.settings.lockPreviousWeeks) {
        return false;
      }
      
      const now = new Date();
      const currentWeek = getWeekNumber(now);
      const currentYear = now.getFullYear();
      
      // Allow modifications only for current week and future
      return { currentWeek, currentYear };
    });
};

module.exports = mongoose.model('TaskCompletion', taskCompletionSchema);