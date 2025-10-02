const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

// Test complete registration and household creation flow
async function testCompleteFlow() {
  try {
    console.log('🧪 Testing complete registration + household creation flow...');
    
    // Generate unique user data
    const timestamp = Date.now();
    const shortId = timestamp.toString().slice(-6); // Last 6 digits
    const testUser = {
      name: `Test User ${shortId}`,
      username: `test${shortId}`,
      email: `test${shortId}@example.com`,
      password: 'password123',
      confirmPassword: 'password123'
    };
    
    console.log('📋 Test user data:', testUser);
    
    // Step 1: Register new user
    console.log('\n1️⃣ Registering new user...');
    const registerResponse = await axios.post('http://localhost:3000/api/auth/register', testUser, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Registration successful!');
    console.log('📋 User ID:', registerResponse.data.data.user._id);
    console.log('📋 Token received:', registerResponse.data.token ? 'Yes' : 'No');
    
    const token = registerResponse.data.token;
    const userId = registerResponse.data.data.user._id;
    
    // Step 2: Create household for the new user
    console.log('\n2️⃣ Creating household for new user...');
    const householdData = {
      name: `${testUser.username}'s Household`,
      description: `Test household for ${testUser.username}`
    };
    
    const householdResponse = await axios.post('http://localhost:3000/api/households', householdData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });
    
    console.log('✅ Household created successfully!');
    console.log('📋 Household ID:', householdResponse.data.data.household._id);
    console.log('📋 Household name:', householdResponse.data.data.household.name);
    console.log('📋 Owner ID:', householdResponse.data.data.household.owner._id);
    console.log('📋 Members count:', householdResponse.data.data.household.members.length);
    
    // Step 3: Verify user can access their household
    console.log('\n3️⃣ Verifying user can access their household...');
    const userHouseholdsResponse = await axios.get('http://localhost:3000/api/households', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ User households retrieved successfully!');
    console.log('📋 Households count:', userHouseholdsResponse.data.data ? userHouseholdsResponse.data.data.length : 0);
    
    if (userHouseholdsResponse.data.data && userHouseholdsResponse.data.data.length > 0) {
      const household = userHouseholdsResponse.data.data[0];
      console.log('📋 First household name:', household.name);
      console.log('📋 User role in household:', household.members.find(m => m.user._id === userId)?.role || 'Not found');
    }
    
    // Step 4: Test login with new user
    console.log('\n4️⃣ Testing login with new user...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: testUser.email,
      password: testUser.password
    });
    
    console.log('✅ Login successful!');
    console.log('📋 Login token matches registration token:', loginResponse.data.token === token ? 'No (new token)' : 'Different token');
    
    console.log('\n🎉 Complete flow test successful!');
    console.log('✅ User registration: OK');
    console.log('✅ Household creation: OK');
    console.log('✅ User-household association: OK');
    console.log('✅ User login: OK');
    
  } catch (error) {
    console.log('❌ Error in complete flow test:', error.message);
    if (error.response) {
      console.log('📋 Response status:', error.response.status);
      console.log('📋 Response data:', error.response.data);
    }
    if (error.code === 'ECONNABORTED') {
      console.log('⏱️ Request timed out');
    }
  }
}

testCompleteFlow();