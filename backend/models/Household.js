const mongoose = require('mongoose');

const householdSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Household name is required'],
    trim: true,
    maxlength: [50, 'Household name cannot exceed 50 characters']
  },
  description: {
    type: String,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  inviteCode: {
    type: String,
    unique: true,
    sparse: true
  },
  settings: {
    weekStartsOn: {
      type: Number,
      default: 1, // Monday
      min: 0,
      max: 6
    },
    pointsPerTask: {
      type: Number,
      default: 1,
      min: 1
    },
    rewardThreshold: {
      type: Number,
      default: 30
    },
    allowTaskModification: {
      type: Boolean,
      default: true
    },
    lockPreviousWeeks: {
      type: Boolean,
      default: true
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Generate unique invite code
householdSchema.methods.generateInviteCode = function() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  this.inviteCode = result;
  return result;
};

// Check if user is member
householdSchema.methods.isMember = function(userId) {
  return this.members.some(member => {
    // Handle both populated and non-populated user field
    const memberUserId = member.user._id ? member.user._id.toString() : member.user.toString();
    return memberUserId === userId.toString() && member.isActive;
  });
};

// Get member role
householdSchema.methods.getMemberRole = function(userId) {
  const member = this.members.find(member => {
    // Handle both populated and non-populated user field
    const memberUserId = member.user._id ? member.user._id.toString() : member.user.toString();
    return memberUserId === userId.toString() && member.isActive;
  });
  return member ? member.role : null;
};

module.exports = mongoose.model('Household', householdSchema);