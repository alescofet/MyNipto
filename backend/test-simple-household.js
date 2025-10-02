const User = require('./models/User');
const Household = require('./models/Household');
const mongoose = require('mongoose');

async function testSimpleHouseholdCreation() {
  console.log('🧪 Testing simple household creation without transactions...');
  
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://127.0.0.1:27017/mynipto');
    console.log('✅ Connected to MongoDB');
    
    // Find test user
    const testUser = await User.findOne({ email: 'test@example.com' });
    if (!testUser) {
      console.log('❌ Test user not found');
      return;
    }
    
    console.log('✅ Found test user:', testUser._id);
    
    // Step 1: Create household without transaction
    console.log('\n1️⃣ Creating household without transaction...');
    
    const householdData = {
      name: 'Simple Test Household',
      description: 'Testing without transaction',
      owner: testUser._id,
      members: [{
        user: testUser._id,
        role: 'owner',
        joinedAt: new Date()
      }],
      settings: {}
    };
    
    const startTime = Date.now();
    const household = await Household.create(householdData);
    const createTime = Date.now();
    
    console.log(`✅ Household created in ${createTime - startTime}ms`);
    console.log('Household ID:', household._id);
    
    // Step 2: Update user separately
    console.log('\n2️⃣ Updating user...');
    
    const updateStart = Date.now();
    const updatedUser = await User.findByIdAndUpdate(
      testUser._id,
      { $addToSet: { households: household._id } },
      { new: true }
    );
    const updateTime = Date.now();
    
    console.log(`✅ User updated in ${updateTime - updateStart}ms`);
    
    // Step 3: Test populate
    console.log('\n3️⃣ Testing populate...');
    
    const populateStart = Date.now();
    await household.populate([
      {
        path: 'members.user',
        select: 'username avatar'
      },
      {
        path: 'owner',
        select: 'username avatar'
      }
    ]);
    const populateTime = Date.now();
    
    console.log(`✅ Populate completed in ${populateTime - populateStart}ms`);
    
    // Step 4: Verify data
    console.log('\n4️⃣ Verifying data...');
    
    const verifyUser = await User.findById(testUser._id);
    const hasHousehold = verifyUser.households.includes(household._id);
    
    console.log('User has household in array:', hasHousehold);
    console.log('Household owner:', household.owner.username);
    console.log('Household members:', household.members.length);
    
    // Clean up
    console.log('\n🧹 Cleaning up...');
    await Household.findByIdAndDelete(household._id);
    await User.findByIdAndUpdate(
      testUser._id,
      { $pull: { households: household._id } }
    );
    
    console.log('✅ Cleanup completed');
    
    const totalTime = Date.now() - startTime;
    console.log(`\n🎉 Total operation completed in ${totalTime}ms`);
    
  } catch (error) {
    console.log('❌ Test failed:');
    console.log('Error message:', error.message);
    console.log('Error stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the test
testSimpleHouseholdCreation();