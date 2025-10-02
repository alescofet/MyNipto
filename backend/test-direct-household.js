const axios = require('axios');

// Test direct household creation
async function testDirectHousehold() {
  try {
    console.log('🔍 Testing direct household creation...');
    
    // First login to get token
    console.log('1️⃣ Logging in...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'test@example.com',
      password: 'password123'
    });
    
    console.log('✅ Login successful');
    const token = loginResponse.data.token;
    
    // Create household
    console.log('2️⃣ Creating household...');
    const householdResponse = await axios.post('http://localhost:3000/api/households', {
      name: 'Direct Test Household',
      description: 'Direct test household'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 second timeout
    });
    
    console.log('✅ Household created successfully!');
    console.log('📋 Household data:', householdResponse.data);
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('📋 Response status:', error.response.status);
      console.log('📋 Response data:', error.response.data);
    }
    if (error.code === 'ECONNABORTED') {
      console.log('⏱️ Request timed out');
    }
  }
}

testDirectHousehold();