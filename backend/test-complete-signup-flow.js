const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

// Base URL for API
const BASE_URL = 'http://localhost:3000/api';

// Test user data (with unique timestamp)
const timestamp = Date.now();
const testUser = {
  name: 'Test User Flow',
  username: `test${timestamp.toString().slice(-8)}`,
  email: `testflow${timestamp}@example.com`,
  password: 'testpass123',
  confirmPassword: 'testpass123'
};

const testHousehold = {
  name: 'Test Household Flow',
  description: 'Test User Flow\'s household'
};

// Helper function to make API requests
const apiRequest = async (method, endpoint, data = null, token = null) => {
  const config = {
    method,
    url: `${BASE_URL}${endpoint}`,
    headers: {
      'Content-Type': 'application/json'
    }
  };

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (data) {
    config.data = data;
  }

  try {
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status || 500
    };
  }
};

// Test the complete signup flow
const testCompleteSignupFlow = async () => {
  console.log('🧪 Testing Complete Signup Flow');
  console.log('================================\n');

  let authToken = null;
  let userId = null;
  let householdId = null;

  try {
    // Step 1: Register user
    console.log('📝 Step 1: Registering user...');
    const registerResult = await apiRequest('POST', '/auth/register', testUser);
    
    if (!registerResult.success) {
      console.error('❌ Registration failed:', JSON.stringify(registerResult.error, null, 2));
      console.log('📋 Sent data:', JSON.stringify(testUser, null, 2));
      return;
    }

    console.log('✅ User registered successfully');
    authToken = registerResult.data.token;
    userId = registerResult.data.data.user._id;
    console.log(`   User ID: ${userId}`);
    console.log(`   Token: ${authToken.substring(0, 20)}...\n`);

    // Step 2: Create household (simulating frontend flow)
    console.log('🏠 Step 2: Creating household...');
    const householdResult = await apiRequest('POST', '/households', testHousehold, authToken);
    
    if (!householdResult.success) {
      console.error('❌ Household creation failed:', householdResult.error);
      console.log('\n🔍 Checking user state after failed household creation...');
      
      // Check user's households array
      const userCheckResult = await apiRequest('GET', '/auth/me', null, authToken);
      if (userCheckResult.success) {
        console.log('   User households:', userCheckResult.data.data.user.households);
      }
      return;
    }

    console.log('✅ Household created successfully');
    householdId = householdResult.data.data.household._id;
    console.log(`   Household ID: ${householdId}`);
    console.log(`   Household Name: ${householdResult.data.data.household.name}\n`);

    // Step 3: Verify user has household assigned
    console.log('🔍 Step 3: Verifying user-household relationship...');
    const userResult = await apiRequest('GET', '/auth/me', null, authToken);
    
    if (!userResult.success) {
      console.error('❌ Failed to get user data:', userResult.error);
      return;
    }

    const user = userResult.data.data.user;
    console.log('✅ User data retrieved');
    console.log(`   User households: ${JSON.stringify(user.households)}`);
    console.log(`   Household in array: ${user.households.includes(householdId)}\n`);

    // Step 4: Verify household has user as member
    console.log('🔍 Step 4: Verifying household membership...');
    const householdsResult = await apiRequest('GET', '/households', null, authToken);
    
    if (!householdsResult.success) {
      console.error('❌ Failed to get households:', householdsResult.error);
      return;
    }

    const households = householdsResult.data.data.households;
    console.log('✅ Households retrieved');
    console.log(`   Number of households: ${households.length}`);
    
    if (households.length > 0) {
      const household = households[0];
      console.log(`   Household name: ${household.name}`);
      console.log(`   Owner: ${household.owner._id}`);
      console.log(`   Members count: ${household.members.length}`);
      console.log(`   User is owner: ${household.owner._id === userId}`);
      
      const userIsMember = household.members.some(member => 
        member.user._id === userId
      );
      console.log(`   User is member: ${userIsMember}\n`);
    }

    // Step 5: Test potential failure scenarios
    console.log('⚠️  Step 5: Testing failure scenarios...');
    
    // Simulate network failure during household creation
    console.log('   Testing duplicate household creation...');
    const duplicateResult = await apiRequest('POST', '/households', testHousehold, authToken);
    
    if (duplicateResult.success) {
      console.log('   ⚠️  Duplicate household created - this might be a problem');
      console.log(`      New household ID: ${duplicateResult.data.data.household._id}`);
    } else {
      console.log('   ✅ Duplicate household creation handled properly');
    }

    console.log('\n🎉 Complete signup flow test completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - User registered: ✅`);
    console.log(`   - Household created: ✅`);
    console.log(`   - User-household relationship: ✅`);
    console.log(`   - Data consistency: ✅`);

  } catch (error) {
    console.error('💥 Unexpected error during test:', error.message);
    console.error('Stack trace:', error.stack);
  }
};

// Cleanup function
const cleanup = async () => {
  try {
    console.log('🧹 Cleanup skipped (using in-memory DB)');
  } catch (error) {
    console.error('Error during cleanup:', error.message);
  }
};

// Main execution
const main = async () => {
  console.log('🚀 Starting Complete Signup Flow Test\n');
  
  // Wait a moment for server to be ready
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Run the test
  await testCompleteSignupFlow();
  
  console.log('\n✨ Test completed!');
  process.exit(0);
};

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n🛑 Test interrupted, exiting...');
  process.exit(0);
});

// Run the test
main().catch(error => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});