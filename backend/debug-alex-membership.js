const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
require('dotenv').config();

async function debugAlexMembership() {
  try {
    // Conectar a MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mynipto');
    console.log('✅ Connected to MongoDB');

    // 1. Buscar usuario Alex
    const alexUser = await User.findOne({ email: 'alex@alex.com' });
    if (!alexUser) {
      console.log('❌ Usuario Alex no encontrado');
      return;
    }
    console.log('👤 Usuario Alex encontrado:');
    console.log('- ID:', alexUser._id);
    console.log('- Email:', alexUser.email);
    console.log('- Households:', alexUser.households);

    // 2. Buscar el household específico
    const householdId = '68d120111f5dbc574da446c7';
    const household = await Household.findById(householdId).populate({
      path: 'members.user',
      select: 'username email'
    });
    
    if (!household) {
      console.log('❌ Household no encontrado');
      return;
    }
    
    console.log('\n🏠 Household encontrado:');
    console.log('- ID:', household._id);
    console.log('- Name:', household.name);
    console.log('- Owner:', household.owner);
    console.log('- Miembros totales:', household.members.length);
    
    // 3. Verificar cada miembro
    console.log('\n👥 Miembros del household:');
    household.members.forEach((member, index) => {
      console.log(`${index + 1}. Usuario ID: ${member.user._id}`);
      console.log(`   Email: ${member.user.email}`);
      console.log(`   Role: ${member.role}`);
      console.log(`   IsActive: ${member.isActive}`);
      console.log(`   JoinedAt: ${member.joinedAt}`);
      
      // Verificar si es Alex
      const isAlex = member.user._id.toString() === alexUser._id.toString();
      console.log(`   ¿Es Alex?: ${isAlex}`);
      console.log('---');
    });
    
    // 4. Probar el método isMember
    const isMemberResult = household.isMember(alexUser._id);
    console.log('\n🔍 Resultado de household.isMember(alexUser._id):', isMemberResult);
    
    // 5. Verificar si Alex es owner
    const isOwner = household.owner.toString() === alexUser._id.toString();
    console.log('🔍 ¿Alex es owner?:', isOwner);
    
    // 6. Buscar manualmente en members
    const alexMember = household.members.find(member => 
      member.user._id.toString() === alexUser._id.toString()
    );
    console.log('\n🔍 Alex encontrado en members:', !!alexMember);
    if (alexMember) {
      console.log('- Role:', alexMember.role);
      console.log('- IsActive:', alexMember.isActive);
      console.log('- JoinedAt:', alexMember.joinedAt);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

debugAlexMembership();