const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function debugHouseholdCreation() {
  try {
    console.log('🔍 Debugging household creation issue...');
    
    // Step 1: Login to get token
    console.log('\n1. Attempting login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'test@example.com',
      password: 'password123'
    });
    
    console.log('✅ Login successful');
    console.log('Token received:', loginResponse.data.token.substring(0, 50) + '...');
    
    const token = loginResponse.data.token;
    
    // Step 2: Test token validation
    console.log('\n2. Testing token validation...');
    try {
      const profileResponse = await axios.get(`${BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Token validation successful');
      console.log('User ID:', profileResponse.data.data.user._id);
    } catch (error) {
      console.log('❌ Token validation failed:', error.response?.data || error.message);
      return;
    }
    
    // Step 3: Attempt household creation
    console.log('\n3. Attempting household creation...');
    const householdData = {
      name: 'Debug Test Household',
      description: 'Testing household creation for debugging'
    };
    
    console.log('Request data:', JSON.stringify(householdData, null, 2));
    console.log('Authorization header:', `Bearer ${token.substring(0, 20)}...`);
    
    try {
      const householdResponse = await axios.post(`${BASE_URL}/households`, householdData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      });
      
      console.log('✅ Household creation successful!');
      console.log('Response:', JSON.stringify(householdResponse.data, null, 2));
      
    } catch (error) {
      console.log('❌ Household creation failed');
      
      if (error.code === 'ECONNRESET') {
        console.log('Connection was reset by server - this indicates the server crashed or hung');
      } else if (error.code === 'ETIMEDOUT') {
        console.log('Request timed out - server is not responding');
      } else if (error.response) {
        console.log('HTTP Error Status:', error.response.status);
        console.log('Error Response:', JSON.stringify(error.response.data, null, 2));
        console.log('Response Headers:', error.response.headers);
      } else {
        console.log('Network/Connection Error:', error.message);
        console.log('Error Code:', error.code);
      }
    }
    
  } catch (error) {
    console.log('❌ Script failed:', error.message);
    if (error.response) {
      console.log('Error Response:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

// Run the debug script
debugHouseholdCreation();