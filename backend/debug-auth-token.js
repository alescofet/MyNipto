const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function debugAuthToken() {
  try {
    console.log('🔍 DEBUGGING AUTH TOKEN\n');
    
    // 1. Login and get detailed token info
    console.log('1. 🔐 Login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'alex@alex.com',
      password: 'alex123'
    });
    
    console.log('Login response status:', loginResponse.status);
    console.log('Login response data:', JSON.stringify(loginResponse.data, null, 2));
    
    if (!loginResponse.data.success) {
      throw new Error('Login failed');
    }
    
    const authToken = loginResponse.data.data.token;
    console.log('\n📝 Token details:');
    console.log('- Token length:', authToken.length);
    console.log('- Token starts with:', authToken.substring(0, 20) + '...');
    console.log('- Token type:', typeof authToken);
    
    // 2. Test different header formats
    console.log('\n2. 🧪 Testing different header formats...');
    
    const headerFormats = [
      { name: 'Bearer format', headers: { Authorization: `Bearer ${authToken}` } },
      { name: 'Direct token', headers: { Authorization: authToken } },
      { name: 'x-auth-token', headers: { 'x-auth-token': authToken } }
    ];
    
    for (const format of headerFormats) {
      try {
        console.log(`\n   Testing ${format.name}:`);
        console.log('   Headers:', JSON.stringify(format.headers, null, 4));
        
        const response = await axios.get(`${BASE_URL}/auth/me`, {
          headers: format.headers
        });
        
        console.log(`   ✅ SUCCESS with ${format.name}`);
        console.log('   Response status:', response.status);
        console.log('   User:', response.data.data.user.username);
        break; // If successful, no need to test other formats
        
      } catch (error) {
        console.log(`   ❌ FAILED with ${format.name}`);
        console.log('   Status:', error.response?.status);
        console.log('   Error:', error.response?.data?.error?.message);
      }
    }
    
    // 3. Test with raw request to see headers
    console.log('\n3. 🔍 Testing with detailed request info...');
    try {
      const response = await axios.get(`${BASE_URL}/auth/me`, {
        headers: { 
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ Detailed request SUCCESS');
      console.log('Response:', JSON.stringify(response.data, null, 2));
      
    } catch (error) {
      console.log('❌ Detailed request FAILED');
      console.log('Request headers sent:', error.config?.headers);
      console.log('Status:', error.response?.status);
      console.log('Response headers:', error.response?.headers);
      console.log('Response data:', JSON.stringify(error.response?.data, null, 2));
    }
    
  } catch (error) {
    console.error('\n💥 CRITICAL ERROR:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

debugAuthToken();