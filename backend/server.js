const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const householdRoutes = require('./routes/households');
const taskRoutes = require('./routes/tasks');
const completionRoutes = require('./routes/completions');
const rewardRoutes = require('./routes/rewards');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const { cache } = require('./middleware/cache');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// Rate limiting - define different limiters for different routes
const standardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Demasiadas solicitudes desde esta IP, por favor intenta más tarde.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// More strict limiter for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 login attempts per 15 minutes
  message: 'Demasiados intentos de inicio de sesión, por favor intenta más tarde',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to routes
// Temporarily disable auth rate limiting to debug registration
// app.use('/api/auth/login', authLimiter);
// app.use('/api/auth/register', authLimiter);
// Temporarily disable general rate limiting to debug household creation
// app.use('/api/', standardLimiter);

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Import logger
const logger = require('./utils/logger');

// Logging middleware
app.use((req, res, next) => {
  // Log request
  logger.info({
    message: `${req.method} ${req.originalUrl}`,
    ip: req.ip,
    userId: req.user ? req.user.id : 'unauthenticated'
  });
  
  // Log response time
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.debug({
      message: `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`,
      responseTime: duration,
      statusCode: res.statusCode
    });
  });
  
  next();
});

// Import database configuration
const { connectDB } = require('./config/database');

// Connect to database
connectDB();

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/households', householdRoutes);
// Apply caching to read-heavy routes (30 seconds)
app.use('/api/tasks', cache(30), taskRoutes);
app.use('/api/completions', cache(30), completionRoutes);
app.use('/api/rewards', cache(30), rewardRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'MyNipto API Server',
    version: '1.0.0',
    documentation: '/api/docs',
    health: '/health'
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log('Unhandled Promise Rejection:', err.message);
  // Close server & exit process
  server.close(() => {
    process.exit(1);
  });
});

module.exports = app;