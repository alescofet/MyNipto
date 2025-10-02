const { validationResult } = require('express-validator');
const logger = require('../utils/logger');

/**
 * Express-validator middleware to handle validation results
 * @returns {Function} Express middleware function
 */
const expressValidate = (req, res, next) => {
  try {
    console.log('🔍 expressValidate: Starting validation for', req.method, req.originalUrl);
    console.log('🔍 expressValidate: Request params:', req.params);
    console.log('🔍 expressValidate: Request body:', req.body);
    
    const errors = validationResult(req);
    console.log('🔍 expressValidate: Validation errors:', errors.array());
    console.log('🔍 expressValidate: errors.isEmpty():', errors.isEmpty());
  
  if (!errors.isEmpty()) {
    // Log validation errors
    logger.debug({
      message: 'Validación fallida',
      path: req.originalUrl,
      method: req.method,
      errors: errors.array()
    });
    
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validación fallida',
        details: errors.array().map(error => ({
          field: error.path || error.param,
          message: error.msg,
          value: error.value
        }))
      }
    });
  }
  
  console.log('🔍 expressValidate: Validation passed, calling next()');
  next();
  } catch (error) {
    console.log('🚨 expressValidate: ERROR CAUGHT:', error);
    return res.status(500).json({
      success: false,
      error: {
        message: 'Error interno en validación'
      }
    });
  }
};

module.exports = expressValidate;