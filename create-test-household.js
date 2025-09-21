const axios = require('axios');

// Configuration
const API_URL = 'http://localhost:3000/api';
const FRONTEND_URL = 'http://localhost:4200';

const TEST_USERS = [
  {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    role: 'owner'
  },
  {
    name: 'Alex',
    email: 'alex@example.com',
    password: 'password123',
    role: 'member'
  },
  {
    name: 'Nicol',
    email: 'nicol@example.com',
    password: 'password123',
    role: 'member'
  }
];

const HOUSEHOLD_DATA = {
  name: 'Test Household',
  description: 'A test household with Alex and Nicol'
};

async function createTestHousehold() {
  try {
    console.log('🏠 Setting up test household with Alex and Nicol...');
    console.log('📋 This will create test accounts and a household for testing purposes.\n');
    
    let mainUserToken;
    let inviteCode;
    
    // Step 1: Setup main user and household
    console.log('1️⃣ Setting up main user and household...');
    
    try {
      // Try to register the main user
         const registerResponse = await axios.post(`${API_URL}/auth/register`, {
           username: TEST_USERS[0].name,
           email: TEST_USERS[0].email,
           password: TEST_USERS[0].password
         });
      
      mainUserToken = registerResponse.data.token;
      console.log('✅ Main user registered successfully');
      
    } catch (error) {
      if (error.response?.status === 409) {
        // User already exists, try to login
        console.log('👤 User already exists, logging in...');
        const loginResponse = await axios.post(`${API_URL}/auth/login`, {
          email: TEST_USERS[0].email,
          password: TEST_USERS[0].password
        });
        mainUserToken = loginResponse.data.token;
        console.log('✅ Main user logged in successfully');
      } else {
        throw error;
      }
    }
    
    // Create household
    try {
      console.log('🏠 Creating household...');
      const householdResponse = await axios.post(`${API_URL}/households`, HOUSEHOLD_DATA, {
        headers: {
          'Authorization': `Bearer ${mainUserToken}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      });
      
      const household = householdResponse.data.data;
      inviteCode = household.inviteCode;
      console.log(`✅ Household created: ${household.name}`);
      console.log(`📋 Invite code: ${inviteCode}`);
      
    } catch (error) {
      if (error.response?.status === 400 && error.response?.data?.message?.includes('already')) {
        // User already has a household, get the existing one
        console.log('🏠 User already has a household, fetching details...');
        const userResponse = await axios.get(`${API_URL}/auth/me`, {
          headers: { 'Authorization': `Bearer ${mainUserToken}` }
        });
        
        const householdId = userResponse.data.data.user.household;
        const householdResponse = await axios.get(`${API_URL}/households/${householdId}`, {
          headers: { 'Authorization': `Bearer ${mainUserToken}` }
        });
        
        inviteCode = householdResponse.data.data.inviteCode;
        console.log(`✅ Using existing household: ${householdResponse.data.data.name}`);
        console.log(`📋 Invite code: ${inviteCode}`);
      } else {
        throw error;
      }
    }
    
    // Step 2: Create Alex and Nicol accounts
    for (let i = 1; i < TEST_USERS.length; i++) {
      const user = TEST_USERS[i];
      console.log(`\n${i + 1}️⃣ Setting up ${user.name}...`);
      
      try {
        // Register user
           const registerResponse = await axios.post(`${API_URL}/auth/register`, {
             username: user.name,
             email: user.email,
             password: user.password
           });
        
        const userToken = registerResponse.data.token;
        console.log(`✅ ${user.name} registered successfully`);
        
        // Join household
        await axios.post(`${API_URL}/auth/join-household`, {
          inviteCode: inviteCode
        }, {
          headers: {
            'Authorization': `Bearer ${userToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`🏠 ${user.name} joined household successfully`);
        
      } catch (error) {
        if (error.response?.status === 409) {
          console.log(`👤 ${user.name} already exists, trying to add to household...`);
          
          // Login existing user
          const loginResponse = await axios.post(`${API_URL}/auth/login`, {
            email: user.email,
            password: user.password
          });
          
          const userToken = loginResponse.data.token;
          
          // Try to join household
          try {
            await axios.post(`${API_URL}/auth/join-household`, {
              inviteCode: inviteCode
            }, {
              headers: {
                'Authorization': `Bearer ${userToken}`,
                'Content-Type': 'application/json'
              }
            });
            console.log(`🏠 ${user.name} joined household successfully`);
          } catch (joinError) {
            if (joinError.response?.data?.message?.includes('already')) {
              console.log(`✅ ${user.name} is already in the household`);
            } else {
              throw joinError;
            }
          }
        } else {
          throw error;
        }
      }
    }
    
    // Step 3: Final verification
    console.log('\n3️⃣ Verifying household setup...');
    const userResponse = await axios.get(`${API_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${mainUserToken}` }
    });
    
    const householdId = userResponse.data.data.user.household;
    const finalHouseholdResponse = await axios.get(`${API_URL}/households/${householdId}`, {
      headers: { 'Authorization': `Bearer ${mainUserToken}` }
    });
    
    const finalHousehold = finalHouseholdResponse.data.data;
    
    console.log('\n🎉 Household setup complete!');
    console.log('═══════════════════════════════════════');
    console.log(`🏠 Household: ${finalHousehold.name}`);
    console.log(`👥 Total Members: ${finalHousehold.members.length + 1}`);
    console.log(`📋 Invite Code: ${finalHousehold.inviteCode}`);
    
    console.log('\n👤 Members:');
    console.log(`   • ${TEST_USERS[0].name} (Owner)`);
    finalHousehold.members.forEach(member => {
      const userName = TEST_USERS.find(u => u.email === member.user.email)?.name || member.user.username;
      console.log(`   • ${userName} (${member.role})`);
    });
    
    console.log('\n🔑 Login Credentials:');
    TEST_USERS.forEach(user => {
      console.log(`   • ${user.name}: ${user.email} / ${user.password}`);
    });
    
    console.log('\n🌐 Frontend URL: http://localhost:4200');
    console.log('\n📖 Next Steps:');
    console.log('   1. Open http://localhost:4200 in your browser');
    console.log('   2. Login with any of the credentials above');
    console.log('   3. Navigate to Settings → Members to see all household members');
    console.log('   4. Start creating and assigning tasks!');
    
  } catch (error) {
    console.error('\n❌ Error setting up test household:');
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Message: ${error.response.data?.message || error.response.data?.error?.message || 'Unknown error'}`);
    } else if (error.code === 'ECONNREFUSED') {
      console.error('   Connection refused - make sure the backend server is running on http://localhost:3000');
    } else {
      console.error(`   ${error.message}`);
    }
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  createTestHousehold();
}

module.exports = { createTestHousehold };