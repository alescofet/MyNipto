const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
require('dotenv').config();

async function debugIsMemberMethod() {
  try {
    // Conectar a MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mynipto');
    console.log('✅ Connected to MongoDB');

    // 1. Buscar usuario Alex
    const alexUser = await User.findOne({ email: 'alex@alex.com' });
    console.log('👤 Alex User ID:', alexUser._id);
    console.log('👤 Alex User ID toString():', alexUser._id.toString());

    // 2. Buscar household SIN populate
    const householdId = '68d120111f5dbc574da446c7';
    const householdWithoutPopulate = await Household.findById(householdId);
    
    console.log('\n🏠 Household SIN populate:');
    console.log('- Miembros:', householdWithoutPopulate.members.length);
    householdWithoutPopulate.members.forEach((member, index) => {
      console.log(`  ${index + 1}. member.user:`, member.user);
      console.log(`     member.user.toString():`, member.user.toString());
      console.log(`     member.isActive:`, member.isActive);
      console.log(`     Comparación: ${member.user.toString()} === ${alexUser._id.toString()} = ${member.user.toString() === alexUser._id.toString()}`);
    });
    
    console.log('\n🔍 isMember SIN populate:', householdWithoutPopulate.isMember(alexUser._id));
    
    // 3. Buscar household CON populate
    const householdWithPopulate = await Household.findById(householdId).populate({
      path: 'members.user',
      select: 'username email'
    });
    
    console.log('\n🏠 Household CON populate:');
    console.log('- Miembros:', householdWithPopulate.members.length);
    householdWithPopulate.members.forEach((member, index) => {
      console.log(`  ${index + 1}. member.user:`, member.user);
      console.log(`     member.user._id:`, member.user._id);
      console.log(`     member.user._id.toString():`, member.user._id.toString());
      console.log(`     member.isActive:`, member.isActive);
      console.log(`     Comparación con _id: ${member.user._id.toString()} === ${alexUser._id.toString()} = ${member.user._id.toString() === alexUser._id.toString()}`);
      
      // Intentar la comparación que hace el método isMember
      try {
        const comparison = member.user.toString() === alexUser._id.toString();
        console.log(`     Comparación toString(): ${member.user.toString()} === ${alexUser._id.toString()} = ${comparison}`);
      } catch (error) {
        console.log(`     Error en comparación toString():`, error.message);
      }
    });
    
    console.log('\n🔍 isMember CON populate:', householdWithPopulate.isMember(alexUser._id));
    
    // 4. Probar manualmente el método isMember paso a paso
    console.log('\n🔧 Debug manual del método isMember:');
    const members = householdWithPopulate.members;
    console.log('- Total members:', members.length);
    
    for (let i = 0; i < members.length; i++) {
      const member = members[i];
      console.log(`\n  Member ${i + 1}:`);
      console.log('  - member.user:', typeof member.user, member.user);
      console.log('  - member.isActive:', member.isActive);
      
      try {
        const userIdString = member.user.toString();
        const alexIdString = alexUser._id.toString();
        const idsMatch = userIdString === alexIdString;
        const isActive = member.isActive;
        const bothConditions = idsMatch && isActive;
        
        console.log(`  - member.user.toString(): "${userIdString}"`);
        console.log(`  - alexUser._id.toString(): "${alexIdString}"`);
        console.log(`  - IDs match: ${idsMatch}`);
        console.log(`  - Is active: ${isActive}`);
        console.log(`  - Both conditions: ${bothConditions}`);
      } catch (error) {
        console.log('  - Error:', error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

debugIsMemberMethod();