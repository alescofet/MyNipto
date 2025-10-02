const axios = require('axios');
const mongoose = require('mongoose');

// Connect directly to MongoDB to test
async function testDirectMongoDB() {
  console.log('🔍 Testing direct MongoDB connection...');
  
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://127.0.0.1:27017/mynipto');
    console.log('✅ Connected to MongoDB');
    
    // Import models
    const User = require('./backend/models/User');
    const Household = require('./backend/models/Household');
    
    // Find test user
    const testUser = await User.findOne({ email: 'test@example.com' });
    if (!testUser) {
      console.log('❌ Test user not found');
      return;
    }
    
    console.log('✅ Found test user:', testUser._id);
    
    // Try to create household directly
    console.log('\n🏠 Creating household directly in MongoDB...');
    
    const householdData = {
      name: 'Direct Test Household',
      description: 'Testing direct creation',
      owner: testUser._id,
      members: [{
        user: testUser._id,
        role: 'owner',
        joinedAt: new Date()
      }],
      settings: {}
    };
    
    console.log('Creating household with data:', householdData);
    
    const startTime = Date.now();
    const household = await Household.create(householdData);
    const endTime = Date.now();
    
    console.log(`✅ Household created successfully in ${endTime - startTime}ms`);
    console.log('Household ID:', household._id);
    
    // Update user
    console.log('\n👤 Updating user households...');
    const updateStart = Date.now();
    
    await User.findByIdAndUpdate(
      testUser._id,
      { $addToSet: { households: household._id } },
      { new: true }
    );
    
    const updateEnd = Date.now();
    console.log(`✅ User updated successfully in ${updateEnd - updateStart}ms`);
    
    // Test populate
    console.log('\n🔗 Testing populate...');
    const populateStart = Date.now();
    
    await household.populate([
      {
        path: 'members.user',
        select: 'username avatar'
      },
      {
        path: 'owner',
        select: 'username avatar'
      }
    ]);
    
    const populateEnd = Date.now();
    console.log(`✅ Populate completed in ${populateEnd - populateStart}ms`);
    
    // Clean up - delete the test household
    await Household.findByIdAndDelete(household._id);
    await User.findByIdAndUpdate(
      testUser._id,
      { $pull: { households: household._id } }
    );
    
    console.log('✅ Test household cleaned up');
    
  } catch (error) {
    console.log('❌ Direct MongoDB test failed:');
    console.log('Error:', error.message);
    console.log('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Test API endpoint with detailed logging
async function testAPIEndpoint() {
  console.log('\n🌐 Testing API endpoint...');
  
  try {
    // Login first
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'test@example.com',
      password: 'password123'
    }, { timeout: 5000 });
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful');
    
    // Test with minimal data
    console.log('\n📡 Sending POST request to /api/households...');
    
    const config = {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 second timeout
    };
    
    const data = {
      name: 'API Test Household'
    };
    
    console.log('Request config:', {
      url: 'http://localhost:3000/api/households',
      method: 'POST',
      headers: config.headers,
      data: data,
      timeout: config.timeout
    });
    
    const startTime = Date.now();
    
    try {
      const response = await axios.post('http://localhost:3000/api/households', data, config);
      const endTime = Date.now();
      
      console.log(`✅ API request successful in ${endTime - startTime}ms`);
      console.log('Response status:', response.status);
      console.log('Response data:', JSON.stringify(response.data, null, 2));
      
    } catch (apiError) {
      const endTime = Date.now();
      console.log(`❌ API request failed after ${endTime - startTime}ms`);
      
      if (apiError.code === 'ECONNABORTED') {
        console.log('⏱️ Request timed out');
      } else if (apiError.response) {
        console.log('HTTP Status:', apiError.response.status);
        console.log('Error Response:', JSON.stringify(apiError.response.data, null, 2));
      } else {
        console.log('Network/Other Error:', apiError.message);
      }
    }
    
  } catch (error) {
    console.log('❌ API test setup failed:', error.message);
  }
}

async function runTests() {
  console.log('🧪 Starting household creation debug tests...');
  
  // Test 1: Direct MongoDB operations
  await testDirectMongoDB();
  
  // Test 2: API endpoint
  await testAPIEndpoint();
  
  console.log('\n🏁 All tests completed');
}

// Run the tests
runTests();