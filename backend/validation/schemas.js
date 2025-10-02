const Joi = require('joi');

// User validation schemas
const userSchemas = {
  register: {
    body: Joi.object({
      name: Joi.string().min(2).max(50).required(),
      email: Joi.string().email().required(),
      password: Joi.string().min(6).required(),
      confirmPassword: Joi.string().valid(Joi.ref('password')).required()
        .messages({ 'any.only': 'Las contraseñas no coinciden' }),
      username: Joi.string().min(2).max(20).required()
    })
  },
  login: {
    body: Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required()
    })
  },
  updateProfile: {
    body: Joi.object({
      name: Joi.string().min(2).max(50),
      email: Joi.string().email(),
      preferences: Joi.object({
        theme: Joi.string().valid('light', 'dark', 'auto'),
        notifications: Joi.object({
          email: Joi.boolean(),
          push: Joi.boolean()
        })
      })
    })
  },
  changePassword: {
    body: Joi.object({
      currentPassword: Joi.string().required(),
      newPassword: Joi.string().min(6).required(),
      confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required()
        .messages({ 'any.only': 'Las nuevas contraseñas no coinciden' })
    })
  }
};

// Task validation schemas
const taskSchemas = {
  create: {
    body: Joi.object({
      title: Joi.string().min(3).max(100).required(),
      description: Joi.string().max(500).allow('', null),
      dueDate: Joi.date().iso().allow(null),
      priority: Joi.string().valid('low', 'medium', 'high'),
      assignedTo: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null),
      points: Joi.number().integer().min(0).max(100).default(0),
      recurring: Joi.object({
        isRecurring: Joi.boolean().default(false),
        frequency: Joi.string().valid('daily', 'weekly', 'monthly').when('isRecurring', {
          is: true,
          then: Joi.required()
        }),
        endDate: Joi.date().iso().allow(null)
      }).default({ isRecurring: false })
    })
  },
  update: {
    params: Joi.object({
      id: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required()
    }),
    body: Joi.object({
      title: Joi.string().min(3).max(100),
      description: Joi.string().max(500).allow('', null),
      dueDate: Joi.date().iso().allow(null),
      priority: Joi.string().valid('low', 'medium', 'high'),
      assignedTo: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null),
      points: Joi.number().integer().min(0).max(100),
      status: Joi.string().valid('pending', 'in_progress', 'completed'),
      recurring: Joi.object({
        isRecurring: Joi.boolean(),
        frequency: Joi.string().valid('daily', 'weekly', 'monthly'),
        endDate: Joi.date().iso().allow(null)
      })
    })
  },
  getById: {
    params: Joi.object({
      id: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required()
    })
  }
};

// Household validation schemas
const householdSchemas = {
  create: {
    body: Joi.object({
      name: Joi.string().min(2).max(50).required(),
      description: Joi.string().max(200).allow('', null)
    })
  },
  update: {
    params: Joi.object({
      id: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required()
    }),
    body: Joi.object({
      name: Joi.string().min(2).max(50),
      description: Joi.string().max(200).allow('', null),
      settings: Joi.object({
        pointsEnabled: Joi.boolean(),
        taskApprovalRequired: Joi.boolean()
      })
    })
  },
  join: {
    body: Joi.object({
      inviteCode: Joi.string().required()
    })
  }
};

module.exports = {
  userSchemas,
  taskSchemas,
  householdSchemas
};