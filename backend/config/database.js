const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mynipto';
    
    // Try to connect to the specified MongoDB URI first
    try {
      console.log(mongoUri);
      
      const conn = await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      });
      
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      await createTestUser();
      return conn;
    } catch (error) {
      console.log('Local MongoDB not available, starting in-memory MongoDB...', error);
      
      // If connection fails, use in-memory MongoDB for development
      if (process.env.NODE_ENV !== 'production') {
        mongod = await MongoMemoryServer.create();
        mongoUri = mongod.getUri();
        
        const conn = await mongoose.connect(mongoUri, {
          useNewUrlParser: true,
          useUnifiedTopology: true,
        });
        
        console.log(`In-Memory MongoDB Connected: ${mongoUri}`);
        await createTestUser();
        return conn;
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
};

// Create a test user for development and testing
const createTestUser = async () => {
  if (process.env.NODE_ENV === 'production') return;
  
  try {
    // Only import these modules when needed
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    
    // Check if test user already exists
    const existingUser = await User.findOne({ email: 'test@example.com' });
    if (existingUser) {
      // Delete existing test user to recreate it with correct password
      await User.deleteOne({ email: 'test@example.com' });
      console.log('Removed existing test user to recreate it');
    }
    
    // Hash password manually to avoid any issues with Mongoose middleware
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    // Create test user with known credentials and pre-hashed password
    const testUser = await User.create({
      name: 'Test User',
      username: 'testuser',
      email: 'test@example.com',
      password: hashedPassword,
      avatar: '👤'
    });
    
    console.log('Test user created successfully:', testUser.username);
  } catch (error) {
    console.error('Error creating test user:', error.message);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    if (mongod) {
      await mongod.stop();
    }
    console.log('Database disconnected');
  } catch (error) {
    console.error('Error disconnecting from database:', error.message);
  }
};

// Set up database event listeners
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

process.on('SIGINT', async () => {
  await disconnectDB();
  console.log('MongoDB connection closed through app termination');
  process.exit(0);
});

module.exports = { connectDB, disconnectDB };