const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const { connectDB } = require('./config/database');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAlexUser() {
  try {
    console.log('👤 Creando usuario alex@alex.com y household "Casa Alex y Nicol"...');
    
    // Conectar a la base de datos
    await connectDB();
    
    // 1. Verificar si el usuario ya existe
    let alexUser = await User.findOne({ email: 'alex@alex.com' });
    
    if (alexUser) {
      console.log('✅ Usuario alex@alex.com ya existe');
    } else {
      // Crear el usuario alex@alex.com
      console.log('📝 Creando usuario alex@alex.com...');
      
      // Hash de la contraseña
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash('password123', salt);
      
      alexUser = await User.create({
        username: 'alex',
        email: 'alex@alex.com',
        password: hashedPassword,
        avatar: '👨‍💼',
        households: []
      });
      
      console.log('✅ Usuario alex@alex.com creado exitosamente');
    }
    
    // 2. Verificar si la household ya existe
    let household = await Household.findOne({ name: 'Casa Alex y Nicol' });
    
    if (household) {
      console.log('✅ Household "Casa Alex y Nicol" ya existe');
    } else {
      // Crear la household
      console.log('🏠 Creando household "Casa Alex y Nicol"...');
      
      household = await Household.create({
        name: 'Casa Alex y Nicol',
        description: 'Hogar de Alex y Nicol',
        owner: alexUser._id,
        members: [{
          user: alexUser._id,
          role: 'owner',
          joinedAt: new Date()
        }],
        settings: {
          allowGuestTasks: false,
          requireApproval: false,
          pointsEnabled: true
        }
      });
      
      console.log('✅ Household "Casa Alex y Nicol" creada exitosamente');
    }
    
    // 3. Asegurar que el usuario tenga la household en su array
    if (!alexUser.households.includes(household._id)) {
      console.log('🔄 Agregando household al array del usuario...');
      
      await User.findByIdAndUpdate(
        alexUser._id,
        { $addToSet: { households: household._id } },
        { new: true }
      );
      
      console.log('✅ Household agregada al array del usuario');
    }
    
    // 4. Verificar que todo esté correcto
    console.log('\n🔍 Verificación final...');
    
    const updatedUser = await User.findById(alexUser._id);
    const updatedHousehold = await Household.findById(household._id);
    
    console.log('Usuario:');
    console.log('- ID:', updatedUser._id);
    console.log('- Email:', updatedUser.email);
    console.log('- Username:', updatedUser.username);
    console.log('- Households:', updatedUser.households);
    
    console.log('\nHousehold:');
    console.log('- ID:', updatedHousehold._id);
    console.log('- Name:', updatedHousehold.name);
    console.log('- Owner:', updatedHousehold.owner);
    console.log('- Members:', updatedHousehold.members);
    
    // 5. Probar la consulta del controlador
    console.log('\n🎯 Probando consulta del controlador...');
    const households = await Household.find({
      'members.user': alexUser._id
    }).populate({
      path: 'members.user',
      select: 'username avatar'
    }).populate({
      path: 'owner',
      select: 'username avatar'
    });
    
    console.log(`📊 Households encontradas: ${households.length}`);
    households.forEach(hh => {
      console.log(`- ${hh.name} (Owner: ${hh.owner?.username})`);
    });
    
    console.log('\n✅ Usuario y household creados/verificados exitosamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔚 Proceso completado');
  }
}

// Ejecutar la creación
createAlexUser();