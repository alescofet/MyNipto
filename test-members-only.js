const axios = require('axios');

async function testMembersEndpoint() {
  try {
    console.log('🔍 Testing household members endpoint only...');
    
    // 1. Login first
    console.log('\n1. Login...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'alex@alex.com',
      password: 'alex123'
    });
    
    const token = loginResponse.data.token;
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    
    // 2. Get user info to get household ID
    console.log('\n2. Getting user info...');
    const meResponse = await axios.get('http://localhost:3000/api/auth/me', { headers });
    const households = meResponse.data.data.user.households;
    
    if (!households || households.length === 0) {
      console.log('❌ User has no households');
      return;
    }
    
    const householdId = typeof households[0] === 'string' ? households[0] : households[0]._id;
    console.log('\n3. Household ID:', householdId);
    
    // 3. Test the members endpoint directly
    console.log('\n4. Testing members endpoint...');
    console.log('URL:', `http://localhost:3000/api/households/${householdId}/members`);
    
    const membersResponse = await axios.get(`http://localhost:3000/api/households/${householdId}/members`, { headers });
    console.log('✅ Success!');
    console.log('Response:', JSON.stringify(membersResponse.data, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
    }
  }
}

testMembersEndpoint();