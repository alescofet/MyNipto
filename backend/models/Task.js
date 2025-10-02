const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: false,
    trim: true,
    maxlength: [100, 'El título de la tarea no puede exceder 100 caracteres'],
    default: 'Nueva tarea'
  },
  description: {
    type: String,
    maxlength: [500, 'La descripción no puede exceder 500 caracteres']
  },
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  emoji: {
    type: String,
    default: '📋'
  },
  category: {
    type: String,
    enum: {
      values: ['gatos', 'cocina', 'limpieza', 'basura', 'ropa'],
      message: 'Categoría no válida'
    },
    default: 'limpieza'
  },
  points: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  estimatedDuration: {
    type: Number, // in minutes
    min: 1
  },
  automation: {
    isAutomated: {
      type: Boolean,
      default: false
    },
    interval: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly', 'monthly'],
      required: false
    },
    dayOfWeek: {
      type: Number, // 0-6 (Sunday-Saturday)
      min: 0,
      max: 6
    },
    dayOfMonth: {
      type: Number, // 1-31
      min: 1,
      max: 31
    },
    time: {
      type: String, // HH:MM format
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Formato de hora inválido']
    },
    nextDueDate: {
      type: Date
    },
    lastGenerated: {
      type: Date
    }
  },
  assignment: {
    type: {
      type: String,
      enum: ['specific', 'rotation', 'anyone'],
      default: 'anyone'
    },
    assignedTo: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    rotationOrder: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    currentRotationIndex: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'archived'],
    default: 'active'
  },
  tags: [{
    type: String,
    trim: true
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Calculate next due date based on automation settings
taskSchema.methods.calculateNextDueDate = function() {
  if (!this.automation.isAutomated) return null;
  
  const now = new Date();
  let nextDate = new Date(now);
  
  switch (this.automation.interval) {
    case 'daily':
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case 'weekly':
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case 'biweekly':
      nextDate.setDate(nextDate.getDate() + 14);
      break;
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
  }
  
  // Set specific day of week if specified
  if (this.automation.dayOfWeek !== undefined) {
    const dayDiff = this.automation.dayOfWeek - nextDate.getDay();
    nextDate.setDate(nextDate.getDate() + (dayDiff >= 0 ? dayDiff : dayDiff + 7));
  }
  
  // Set specific day of month if specified
  if (this.automation.dayOfMonth) {
    nextDate.setDate(this.automation.dayOfMonth);
  }
  
  // Set time if specified
  if (this.automation.time) {
    const [hours, minutes] = this.automation.time.split(':').map(Number);
    nextDate.setHours(hours, minutes, 0, 0);
  }
  
  return nextDate;
};

// Get next assigned user for rotation
taskSchema.methods.getNextAssignedUser = function() {
  if (this.assignment.type !== 'rotation' || !this.assignment.rotationOrder.length) {
    return null;
  }
  
  const currentIndex = this.assignment.currentRotationIndex || 0;
  return this.assignment.rotationOrder[currentIndex];
};

// Advance rotation to next user
taskSchema.methods.advanceRotation = function() {
  if (this.assignment.type === 'rotation' && this.assignment.rotationOrder.length > 0) {
    this.assignment.currentRotationIndex = 
      (this.assignment.currentRotationIndex + 1) % this.assignment.rotationOrder.length;
  }
};

module.exports = mongoose.model('Task', taskSchema);