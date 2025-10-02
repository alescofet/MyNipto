const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let authToken = '';
let householdId = '';

async function testCompleteFunctionality() {
  try {
    console.log('🧪 TESTING COMPLETE FUNCTIONALITY\n');
    
    // 1. Login
    console.log('1. 🔐 Login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'alex@alex.com',
      password: 'alex123'
    });
    
    if (!loginResponse.data.success) {
      throw new Error('Login failed');
    }
    
    authToken = loginResponse.data.token;
    console.log('   ✅ Login successful');
    
    // 2. Get user info and household
    console.log('\n2. 👤 Getting user info...');
    const userResponse = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (!userResponse.data.success) {
      throw new Error('Failed to get user info');
    }
    
    const user = userResponse.data.data.user;
    householdId = user.households && user.households.length > 0 ? user.households[0]._id : null;
    console.log(`   ✅ User info retrieved. Household ID: ${householdId}`);
    
    if (!householdId) {
      throw new Error('User has no household assigned');
    }
    
    // 3. Test members endpoint
    console.log('\n3. 👥 Testing members endpoint...');
    const membersResponse = await axios.get(`${BASE_URL}/households/${householdId}/members`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (!membersResponse.data.success) {
      throw new Error('Failed to get members');
    }
    
    const members = membersResponse.data.data.members;
    console.log(`   ✅ Members retrieved successfully (${members.length} members)`);
    members.forEach((member, index) => {
      console.log(`      ${index + 1}. ${member.user.username} (${member.role}) - Active: ${member.isActive}`);
    });
    
    // 4. Test task creation with member assignment
    console.log('\n4. 📝 Testing task creation with member assignment...');
    const taskData = {
      title: 'Test Task with Assignment',
      description: 'This is a test task to verify member assignment works',
      assignedTo: members[0].user._id, // Assign to first member
      priority: 'medium',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days from now
    };
    
    const createTaskResponse = await axios.post(`${BASE_URL}/tasks`, taskData, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (!createTaskResponse.data.success) {
      throw new Error('Failed to create task');
    }
    
    const createdTask = createTaskResponse.data.data.task;
    console.log(`   ✅ Task created successfully`);
    console.log(`      - ID: ${createdTask._id}`);
    console.log(`      - Title: ${createdTask.title}`);
    console.log(`      - Assigned to: ${createdTask.assignedTo.username}`);
    console.log(`      - Priority: ${createdTask.priority}`);
    
    // 5. Test getting tasks
    console.log('\n5. 📋 Testing get tasks...');
    const tasksResponse = await axios.get(`${BASE_URL}/tasks`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (!tasksResponse.data.success) {
      throw new Error('Failed to get tasks');
    }
    
    const tasks = tasksResponse.data.data.tasks;
    console.log(`   ✅ Tasks retrieved successfully (${tasks.length} tasks)`);
    tasks.forEach((task, index) => {
      console.log(`      ${index + 1}. ${task.title} - Assigned to: ${task.assignedTo ? task.assignedTo.username : 'Unassigned'}`);
    });
    
    // 6. Test household info
    console.log('\n6. 🏠 Testing household info...');
    const householdResponse = await axios.get(`${BASE_URL}/households/${householdId}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (!householdResponse.data.success) {
      throw new Error('Failed to get household info');
    }
    
    const household = householdResponse.data.data.household;
    console.log(`   ✅ Household info retrieved`);
    console.log(`      - Name: ${household.name}`);
    console.log(`      - Members: ${household.members.length}`);
    console.log(`      - Owner: ${household.owner.username}`);
    
    console.log('\n🎉 ALL TESTS PASSED! The application is working correctly.');
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Response:', error.response.data);
    }
  }
}

testCompleteFunctionality();