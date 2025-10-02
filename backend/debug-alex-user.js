const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const { connectDB } = require('./config/database');
require('dotenv').config();

async function debugAlexUser() {
  try {
    console.log('🔍 Iniciando debug del usuario alex@alex.com...');
    
    // Conectar a la base de datos
    await connectDB();
    
    // 1. Buscar el usuario alex@alex.com
    console.log('\n📝 Buscando usuario alex@alex.com...');
    const alexUser = await User.findOne({ email: 'alex@alex.com' });
    
    if (!alexUser) {
      console.log('❌ Usuario alex@alex.com NO encontrado en la base de datos');
      return;
    }
    
    console.log('✅ Usuario encontrado:');
    console.log('- ID:', alexUser._id);
    console.log('- Username:', alexUser.username);
    console.log('- Email:', alexUser.email);
    console.log('- Households array:', alexUser.households);
    console.log('- Número de households:', alexUser.households.length);
    
    // 2. Buscar la household "Casa Alex y Nicol"
    console.log('\n🏠 Buscando household "Casa Alex y Nicol"...');
    const household = await Household.findOne({ name: 'Casa Alex y Nicol' });
    
    if (!household) {
      console.log('❌ Household "Casa Alex y Nicol" NO encontrada en la base de datos');
    } else {
      console.log('✅ Household encontrada:');
      console.log('- ID:', household._id);
      console.log('- Name:', household.name);
      console.log('- Owner:', household.owner);
      console.log('- Members:', household.members);
      
      // Verificar si el usuario es miembro
      const isMember = household.members.some(member => 
        member.user.toString() === alexUser._id.toString()
      );
      console.log('- ¿Alex es miembro?:', isMember);
      
      // Verificar si el usuario es owner
      const isOwner = household.owner.toString() === alexUser._id.toString();
      console.log('- ¿Alex es owner?:', isOwner);
    }
    
    // 3. Buscar todas las households donde alex es miembro
    console.log('\n🔍 Buscando todas las households donde alex es miembro...');
    const userHouseholds = await Household.find({
      'members.user': alexUser._id
    });
    
    console.log(`📊 Households encontradas donde alex es miembro: ${userHouseholds.length}`);
    
    for (const hh of userHouseholds) {
      console.log(`- ${hh.name} (ID: ${hh._id})`);
      const memberInfo = hh.members.find(m => m.user.toString() === alexUser._id.toString());
      console.log(`  Role: ${memberInfo?.role}, Joined: ${memberInfo?.joinedAt}`);
    }
    
    // 4. Verificar consistencia entre User.households y Household.members
    console.log('\n🔄 Verificando consistencia de datos...');
    
    if (alexUser.households.length > 0) {
      console.log('Households en el array del usuario:');
      for (const hhId of alexUser.households) {
        const hhFromUser = await Household.findById(hhId);
        if (hhFromUser) {
          console.log(`- ${hhFromUser.name} (ID: ${hhFromUser._id})`);
        } else {
          console.log(`- ❌ Household con ID ${hhId} no existe`);
        }
      }
    }
    
    // 5. Simular la consulta del controlador getHouseholds
    console.log('\n🎯 Simulando consulta del controlador getHouseholds...');
    const controllerQuery = await Household.find({
      'members.user': alexUser._id
    }).populate({
      path: 'members.user',
      select: 'username avatar'
    }).populate({
      path: 'owner',
      select: 'username avatar'
    });
    
    console.log(`📋 Resultado de la consulta del controlador: ${controllerQuery.length} households`);
    controllerQuery.forEach(hh => {
      console.log(`- ${hh.name} (Owner: ${hh.owner?.username})`);
    });
    
  } catch (error) {
    console.error('❌ Error durante el debug:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔚 Debug completado');
  }
}

// Ejecutar el debug
debugAlexUser();