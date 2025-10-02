const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testTaskCreation() {
  try {
    console.log('🧪 TESTING TASK CREATION\n');
    
    // 1. Login
    console.log('1. 🔐 Login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'alex@alex.com',
      password: 'alex123'
    });
    
    const authToken = loginResponse.data.token;
    console.log('   ✅ Login successful');
    
    // 2. Get user info
    console.log('\n2. 👤 Getting user info...');
    const userResponse = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    const user = userResponse.data.data.user;
    const householdId = user.households[0]._id;
    console.log(`   ✅ User: ${user.username}, Household: ${householdId}`);
    
    // 3. Get members
    console.log('\n3. 👥 Getting members...');
    const membersResponse = await axios.get(`${BASE_URL}/households/${householdId}/members`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    const members = membersResponse.data.data.members;
    console.log(`   ✅ Found ${members.length} members`);
    const firstMember = members[0];
    console.log(`   - First member: ${firstMember.user.username} (ID: ${firstMember.user._id})`);
    
    // 4. Create task
    console.log('\n4. 📝 Creating task...');
    const taskData = {
      householdId: householdId,
      title: 'Test Task',
      description: 'This is a test task',
      assignedTo: firstMember._id,
      priority: 'medium',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    };
    
    console.log('   Task data:', JSON.stringify(taskData, null, 2));
    
    const taskResponse = await axios.post(`${BASE_URL}/tasks`, taskData, {
      headers: { 
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 second timeout
    });
    
    console.log('   ✅ Task created successfully!');
    console.log('   Response:', JSON.stringify(createTaskResponse.data, null, 2));
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Response:', JSON.stringify(error.response.data, null, 2));
    }
    if (error.code === 'ECONNABORTED') {
      console.error('   Request timed out');
    }
  }
}

testTaskCreation();