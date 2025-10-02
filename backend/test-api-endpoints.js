const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let authToken = '';
let userId = '';
let householdId = '';

async function testAPIEndpoints() {
    console.log('🧪 TESTING API ENDPOINTS\n');
    
    try {
        // 1. Test Authentication
        console.log('1. 🔐 Testing Authentication...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'alex@alex.com',
            password: 'password123'
        });
        
        console.log('Login response structure:', JSON.stringify(loginResponse.data, null, 2));
        
        if (loginResponse.status === 200) {
            authToken = loginResponse.data.token;
            userId = loginResponse.data.data.user._id;
            householdId = loginResponse.data.data.user.households[0]._id;
            console.log('   ✅ Login endpoint working');
            if (authToken) {
                console.log(`   📋 Token: ${authToken.substring(0, 20)}...`);
            } else {
                console.log('   ⚠️ Token is undefined');
            }
            console.log(`   📋 User ID: ${userId}`);
            console.log(`   📋 Household ID: ${householdId}`);
        }
        
        const headers = { Authorization: `Bearer ${authToken}` };
        
        // 2. Test User Endpoints
        console.log('\n2. 👤 Testing User Endpoints...');
        const userResponse = await axios.get(`${BASE_URL}/auth/me`, { headers });
        if (userResponse.status === 200) {
            console.log('   ✅ GET /auth/me working');
            console.log(`   📋 User: ${userResponse.data.data.user.email}`);
        }
        
        // 3. Test Household Endpoints
        console.log('\n3. 🏠 Testing Household Endpoints...');
        const householdResponse = await axios.get(`${BASE_URL}/households/${householdId}`, { headers });
        if (householdResponse.status === 200) {
            console.log('   ✅ GET /households/:id working');
            console.log(`   📋 Household: ${householdResponse.data.data.household.name}`);
        }
        
        const membersResponse = await axios.get(`${BASE_URL}/households/${householdId}/members`, { headers });
        if (membersResponse.status === 200) {
            console.log('   ✅ GET /households/:id/members working');
            console.log(`   📋 Members: ${membersResponse.data.data.members.length}`);
        }
        
        // 4. Test Tasks Endpoints
        console.log('\n4. 📝 Testing Tasks Endpoints...');
        const tasksResponse = await axios.get(`${BASE_URL}/tasks`, { headers });
        if (tasksResponse.status === 200) {
            console.log('   ✅ GET /tasks working');
            console.log(`   📋 Tasks found: ${tasksResponse.data.data.tasks.length}`);
        }
        
        // Create a test task
        const createTaskResponse = await axios.post(`${BASE_URL}/tasks`, {
            householdId: householdId,
            title: 'API Test Task',
            description: 'Testing API endpoints',
            priority: 'low',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        }, { headers });
        
        if (createTaskResponse.status === 201) {
            console.log('   ✅ POST /tasks working');
            const taskId = createTaskResponse.data.data.task._id;
            
            // Test get single task
            const singleTaskResponse = await axios.get(`${BASE_URL}/tasks/${taskId}`, { headers });
            if (singleTaskResponse.status === 200) {
                console.log('   ✅ GET /tasks/:id working');
            }
            
            // Test update task
            const updateTaskResponse = await axios.put(`${BASE_URL}/tasks/${taskId}`, {
                title: 'Updated API Test Task',
                status: 'in_progress'
            }, { headers });
            
            if (updateTaskResponse.status === 200) {
                console.log('   ✅ PUT /tasks/:id working');
            }
            
            // Test delete task
            const deleteTaskResponse = await axios.delete(`${BASE_URL}/tasks/${taskId}`, { headers });
            if (deleteTaskResponse.status === 200) {
                console.log('   ✅ DELETE /tasks/:id working');
            }
        }
        
        console.log('\n🎉 ALL API ENDPOINTS TESTED SUCCESSFULLY!');
        
    } catch (error) {
        console.error('❌ API Test Error:', error.response?.data || error.message);
        console.error('Status:', error.response?.status);
        console.error('Endpoint:', error.config?.url);
    }
}

testAPIEndpoints();