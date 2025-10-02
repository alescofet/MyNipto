const axios = require('axios');

async function testAPI() {
  try {
    console.log('🔍 Testing API endpoints...');
    
    // 1. Login first
    console.log('\n1. Testing login...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'alex@alex.com',
      password: 'alex123'
    });
    
    console.log('✅ Login successful');
    console.log('Login response:', JSON.stringify(loginResponse.data, null, 2));
    const token = loginResponse.data.token;
    const user = loginResponse.data.user;
    console.log('User:', user?.name || 'No name', 'Household:', user?.household || 'No household');
    
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    
    // 2. Get current user
    console.log('\n2. Testing /api/auth/me...');
    const meResponse = await axios.get('http://localhost:3000/api/auth/me', { headers });
    console.log('✅ /api/auth/me successful');
    console.log('User household:', meResponse.data.data.user.household);
    
    // 3. Test household members if household exists
    const households = meResponse.data.data.user.households;
    if (households && households.length > 0) {
      const household = households[0];
      const householdId = typeof household === 'string' ? household : household._id;
      
      console.log('\n3. Testing household members endpoint...');
      console.log('Household ID:', householdId);
      
      try {
        const membersResponse = await axios.get(`http://localhost:3000/api/households/${householdId}/members`, { headers });
        console.log('✅ Household members endpoint successful');
        console.log('Members response:', JSON.stringify(membersResponse.data, null, 2));
      } catch (error) {
        console.error('❌ Error getting household members:', error.response?.data || error.message);
      }
    } else {
      console.log('⚠️ User has no household assigned');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testAPI();