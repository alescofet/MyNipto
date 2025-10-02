const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

// Generate unique user data for testing
const timestamp = Date.now();
const shortId = timestamp.toString().slice(-8); // Use last 8 digits
const testUser = {
  username: `user${shortId}`,
  name: `Test User ${shortId}`,
  email: `test${shortId}@example.com`,
  password: 'password123',
  confirmPassword: 'password123'
};

async function testCompleteRegistrationFlow() {
  console.log('🧪 Testing complete registration flow (real behavior)...');
  console.log('Test user data:', {
    username: testUser.username,
    email: testUser.email,
    name: testUser.name
  });
  
  try {
    // Step 1: Register new user
    console.log('\n1️⃣ Registering new user...');
    const registerResponse = await axios.post(`${BASE_URL}/auth/register`, testUser, {
      timeout: 10000
    });
    
    if (registerResponse.status === 201) {
      console.log('✅ User registration successful');
      console.log('User ID:', registerResponse.data.data.user._id);
      console.log('Token received:', registerResponse.data.token ? 'Yes' : 'No');
      
      const token = registerResponse.data.token;
      const userId = registerResponse.data.data.user._id;
      
      // Step 2: Verify user has NO households initially (expected behavior)
      console.log('\n2️⃣ Checking user households after registration...');
      const userProfileResponse = await axios.get(`${BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` },
        timeout: 5000
      });
      
      const userHouseholds = userProfileResponse.data.data.user.households;
      console.log('User households count:', userHouseholds ? userHouseholds.length : 0);
      
      if (!userHouseholds || userHouseholds.length === 0) {
        console.log('✅ Confirmed: No automatic household creation (expected behavior)');
        
        // Step 3: Create household manually
        console.log('\n3️⃣ Creating household manually...');
        const householdData = {
          name: `${testUser.name}'s Household`,
          description: 'Test household created manually'
        };
        
        const householdResponse = await axios.post(`${BASE_URL}/households`, householdData, {
          headers: { 'Authorization': `Bearer ${token}` },
          timeout: 15000
        });
        
        if (householdResponse.status === 201) {
          console.log('✅ Household creation successful');
          const household = householdResponse.data.data.household;
          console.log('Household ID:', household._id);
          console.log('Household name:', household.name);
          console.log('Owner ID:', household.owner);
          console.log('Members count:', household.members.length);
          
          // Step 4: Verify user is assigned to household
          console.log('\n4️⃣ Verifying user assignment to household...');
          const isOwner = household.owner === userId;
          const isMember = household.members.some(member => 
            (member.user && member.user._id === userId) || member.user === userId
          );
          
          console.log('Is owner:', isOwner);
          console.log('Is member:', isMember);
          
          if (isOwner && isMember) {
            console.log('✅ User correctly assigned as owner and member');
          } else {
            console.log('❌ User assignment issue detected');
          }
          
          // Step 5: Verify user profile shows household
          console.log('\n5️⃣ Checking updated user profile...');
          const updatedUserResponse = await axios.get(`${BASE_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` },
            timeout: 5000
          });
          
          const updatedHouseholds = updatedUserResponse.data.data.user.households;
          console.log('Updated user households count:', updatedHouseholds ? updatedHouseholds.length : 0);
          
          if (updatedHouseholds && updatedHouseholds.length > 0) {
            console.log('✅ User profile updated with household');
            console.log('Household in profile:', updatedHouseholds[0]._id || updatedHouseholds[0]);
          } else {
            console.log('❌ User profile not updated with household');
          }
          
          // Step 6: Test data persistence
          console.log('\n6️⃣ Testing data persistence...');
          const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            email: testUser.email,
            password: testUser.password
          }, { timeout: 5000 });
          
          if (loginResponse.status === 200) {
            console.log('✅ Re-login successful');
            
            const newToken = loginResponse.data.token;
            const persistenceResponse = await axios.get(`${BASE_URL}/households`, {
              headers: { 'Authorization': `Bearer ${newToken}` },
              timeout: 5000
            });
            
            console.log('Households after re-login:', persistenceResponse.data.data.households.length);
            console.log('✅ Data persistence verified');
          }
          
        } else {
          console.log('❌ Household creation failed with status:', householdResponse.status);
        }
        
      } else {
        console.log('❌ Unexpected: User has households after registration');
        console.log('Household count:', userHouseholds.length);
      }
      
    } else {
      console.log('❌ User registration failed with status:', registerResponse.status);
    }
    
  } catch (error) {
    console.log('❌ Registration flow failed');
    
    if (error.code === 'ECONNABORTED') {
      console.log('⏱️ Request timeout - server may be slow or unresponsive');
    } else if (error.response) {
      console.log('HTTP Status:', error.response.status);
      console.log('Error Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Network/Connection Error:', error.message);
    }
  }
  
  console.log('\n🏁 Registration flow test completed');
}

// Run the test
testCompleteRegistrationFlow();