const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true
  },
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  loser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['bubble_tea', 'pizza'],
    required: true
  },
  pointDifference: {
    type: Number,
    required: true,
    min: 30
  },
  winnerPoints: {
    type: Number,
    required: true
  },
  loserPoints: {
    type: Number,
    required: true
  },
  period: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    weekNumber: Number,
    year: Number
  },
  status: {
    type: String,
    enum: ['pending', 'claimed', 'expired'],
    default: 'pending'
  },
  claimedAt: {
    type: Date
  },
  expiresAt: {
    type: Date,
    required: true
  },
  notes: {
    type: String,
    maxlength: [200, 'Las notas no pueden exceder 200 caracteres']
  },
  metadata: {
    triggeredBy: {
      type: String,
      enum: ['weekly_check', 'manual_trigger', 'task_completion'],
      default: 'weekly_check'
    },
    calculationDetails: {
      type: mongoose.Schema.Types.Mixed
    }
  }
}, {
  timestamps: true
});

// Set expiration date before saving (30 days from creation)
rewardSchema.pre('save', function(next) {
  if (this.isNew && !this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  }
  next();
});

// Static method to create reward from point difference
rewardSchema.statics.createFromPointDifference = function(household, winner, loser, winnerPoints, loserPoints, period) {
  const pointDifference = winnerPoints - loserPoints;
  
  if (pointDifference < 30) {
    throw new Error('La diferencia de puntos debe ser al menos 30 para crear una recompensa');
  }
  
  // Determine reward type based on point difference
  let rewardType;
  if (pointDifference >= 50) {
    rewardType = 'pizza';
  } else {
    rewardType = 'bubble_tea';
  }
  
  return this.create({
    household,
    winner,
    loser,
    type: rewardType,
    pointDifference,
    winnerPoints,
    loserPoints,
    period,
    metadata: {
      triggeredBy: 'weekly_check',
      calculationDetails: {
        threshold: 30,
        actualDifference: pointDifference,
        rewardTypeReason: pointDifference >= 50 ? 'High difference (≥50)' : 'Standard difference (30-49)'
      }
    }
  });
};

// Static method to check and create weekly rewards
rewardSchema.statics.checkWeeklyRewards = async function(household) {
  const TaskCompletion = mongoose.model('TaskCompletion');
  const User = mongoose.model('User');
  
  // Get current week boundaries
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay()); // Start of current week (Sunday)
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6); // End of current week (Saturday)
  endOfWeek.setHours(23, 59, 59, 999);
  
  // Get all household members
  const householdDoc = await mongoose.model('Household').findById(household).populate('members.user');
  const activeMembers = householdDoc.members.filter(m => m.isActive).map(m => m.user._id);
  
  // Calculate points for each member this week
  const memberPoints = {};
  for (const memberId of activeMembers) {
    const points = await TaskCompletion.getUserPoints(household, memberId, startOfWeek, endOfWeek);
    memberPoints[memberId.toString()] = points.length > 0 ? points[0].totalPoints : 0;
  }
  
  // Find pairs with point difference >= 30
  const rewards = [];
  const memberIds = Object.keys(memberPoints);
  
  for (let i = 0; i < memberIds.length; i++) {
    for (let j = i + 1; j < memberIds.length; j++) {
      const member1Id = memberIds[i];
      const member2Id = memberIds[j];
      const points1 = memberPoints[member1Id];
      const points2 = memberPoints[member2Id];
      
      const difference = Math.abs(points1 - points2);
      
      if (difference >= 30) {
        const winner = points1 > points2 ? member1Id : member2Id;
        const loser = points1 > points2 ? member2Id : member1Id;
        const winnerPoints = Math.max(points1, points2);
        const loserPoints = Math.min(points1, points2);
        
        // Check if reward already exists for this period
        const existingReward = await this.findOne({
          household,
          winner,
          loser,
          'period.startDate': startOfWeek,
          'period.endDate': endOfWeek
        });
        
        if (!existingReward) {
          const reward = await this.createFromPointDifference(
            household,
            winner,
            loser,
            winnerPoints,
            loserPoints,
            {
              startDate: startOfWeek,
              endDate: endOfWeek,
              weekNumber: getWeekNumber(now),
              year: now.getFullYear()
            }
          );
          rewards.push(reward);
        }
      }
    }
  }
  
  return rewards;
};

// Helper function to calculate week number
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Method to claim reward
rewardSchema.methods.claim = function() {
  if (this.status !== 'pending') {
    throw new Error('La recompensa ya ha sido reclamada o ha expirado');
  }
  
  if (new Date() > this.expiresAt) {
    this.status = 'expired';
    throw new Error('La recompensa ha expirado');
  }
  
  this.status = 'claimed';
  this.claimedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Reward', rewardSchema);