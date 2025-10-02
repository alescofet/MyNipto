const Joi = require('joi');
const logger = require('../utils/logger');

/**
 * Create validation middleware with Joi schema
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
const validate = (schema) => {
  return (req, res, next) => {
    console.log('🔍 Joi validate: MIDDLEWARE EXECUTING for', req.method, req.originalUrl);
    console.log('🔍 Joi validate: Request body:', req.body);
    console.log('🔍 Joi validate: Schema keys:', Object.keys(schema));
    
    const validationOptions = {
      abortEarly: false,
      allowUnknown: true,
      stripUnknown: true
    };
    
    // Determine which part of the request to validate
    const validationTargets = {
      body: req.body,
      query: req.query,
      params: req.params
    };
    
    // Validate each target against its schema
    const validationResults = {};
    let hasErrors = false;
    
    Object.keys(schema).forEach(key => {
      if (validationTargets[key]) {
        const { error, value } = schema[key].validate(
          validationTargets[key],
          validationOptions
        );
        
        if (error) {
          console.error('🔍 Joi validation error:', error.details);
          console.error('🔍 Joi validation error details:', error.details.map(d => ({ field: d.path.join('.'), message: d.message })));
          hasErrors = true;
          validationResults[key] = error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message.replace(/['"]/g, ''),
            type: detail.type
          }));
        } else {
          // Replace request data with validated data
          req[key] = value;
        }
      }
    });
    
    if (hasErrors) {
      // Log validation errors
      logger.debug({
        message: 'Validación fallida',
        path: req.originalUrl,
        method: req.method,
        errors: validationResults
      });
      
      return res.status(400).json({
        success: false,
        error: {
          message: 'Validación fallida',
          details: validationResults
        }
      });
    }
    
    next();
  };
};

module.exports = validate;