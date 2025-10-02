const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testHouseholdCreation() {
  console.log('🧪 Testing household creation with timeout handling...');
  
  try {
    // Step 1: Login with test user
    console.log('1️⃣ Logging in with test user...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'test@example.com',
      password: 'password123'
    }, { timeout: 5000 });
    
    if (loginResponse.status !== 200) {
      console.log('❌ Login failed');
      return;
    }
    
    console.log('✅ Login successful');
    const token = loginResponse.data.token;
    const userId = loginResponse.data.data.user._id;
    console.log('User ID:', userId);
    
    // Step 2: Try to create household with shorter timeout
    console.log('\n2️⃣ Creating household...');
    console.log('⏱️ Using 5 second timeout...');
    
    const householdData = {
      name: 'Test Household Simple',
      description: 'Simple test household'
    };
    
    console.log('Sending request to:', `${BASE_URL}/households`);
    console.log('Request data:', householdData);
    console.log('Authorization header:', `Bearer ${token.substring(0, 20)}...`);
    
    const startTime = Date.now();
    
    try {
      const householdResponse = await axios.post(`${BASE_URL}/households`, householdData, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
      
      const endTime = Date.now();
      console.log(`✅ Household creation successful in ${endTime - startTime}ms`);
      console.log('Response status:', householdResponse.status);
      console.log('Household ID:', householdResponse.data.data.household._id);
      console.log('Household name:', householdResponse.data.data.household.name);
      
    } catch (householdError) {
      const endTime = Date.now();
      console.log(`❌ Household creation failed after ${endTime - startTime}ms`);
      
      if (householdError.code === 'ECONNABORTED') {
        console.log('⏱️ Request timed out after 5 seconds');
        console.log('🔍 This suggests the server is hanging on the household creation endpoint');
      } else if (householdError.response) {
        console.log('HTTP Status:', householdError.response.status);
        console.log('Error Response:', JSON.stringify(householdError.response.data, null, 2));
      } else {
        console.log('Network Error:', householdError.message);
      }
    }
    
  } catch (error) {
    console.log('❌ Test failed');
    
    if (error.response) {
      console.log('HTTP Status:', error.response.status);
      console.log('Error Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Error:', error.message);
    }
  }
  
  console.log('\n🏁 Test completed');
}

// Run the test
testHouseholdCreation();