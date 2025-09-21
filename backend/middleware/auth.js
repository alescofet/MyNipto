const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - require authentication
const protect = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'No autorizado para acceder a esta ruta' }
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { message: 'No se encontró usuario con este token' }
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        error: { message: 'La cuenta de usuario está desactivada' }
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { message: 'No autorizado para acceder a esta ruta' }
    });
  }
};

// Check if user is member of household
const householdMember = async (req, res, next) => {
  try {
    const Household = require('../models/Household');
    const householdId = req.params.householdId || req.body.household;

    if (!householdId) {
      return res.status(400).json({
        success: false,
        error: { message: 'ID del hogar es requerido' }
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'No autorizado para acceder a este hogar' }
      });
    }

    req.household = household;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Error del servidor verificando membresía del hogar' }
    });
  }
};

// Check if user has admin role in household
const householdAdmin = async (req, res, next) => {
  try {
    const userRole = req.household.getMemberRole(req.user._id);

    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Se requieren privilegios de administrador para esta acción' }
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Error del servidor verificando privilegios de administrador' }
    });
  }
};

// Check if user is owner of household
const householdOwner = async (req, res, next) => {
  try {
    if (req.household.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: { message: 'Se requieren privilegios de propietario para esta acción' }
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Error del servidor verificando privilegios de propietario' }
    });
  }
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      }
    } catch (error) {
      // Ignore token errors for optional auth
    }
  }

  next();
};

module.exports = {
  protect,
  householdMember,
  householdAdmin,
  householdOwner,
  optionalAuth
};