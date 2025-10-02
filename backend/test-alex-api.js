const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const { connectDB } = require('./config/database');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Configurar axios para usar el servidor local
const API_BASE = 'http://localhost:3000/api';

async function testAlexAPI() {
  try {
    console.log('🧪 Probando API para usuario alex@alex.com...');
    
    // Primero asegurar que el usuario existe en la base de datos
    await connectDB();
    
    let alexUser = await User.findOne({ email: 'alex@alex.com' });
    
    if (!alexUser) {
      console.log('📝 Creando usuario alex@alex.com...');
      
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash('password123', salt);
      
      alexUser = await User.create({
        username: 'alex',
        email: 'alex@alex.com',
        password: hashedPassword,
        avatar: '👨‍💼',
        households: []
      });
      
      // Crear household
      const household = await Household.create({
        name: 'Casa Alex y Nicol',
        description: 'Hogar de Alex y Nicol',
        owner: alexUser._id,
        members: [{
          user: alexUser._id,
          role: 'owner',
          joinedAt: new Date()
        }],
        settings: {}
      });
      
      // Agregar household al usuario
      await User.findByIdAndUpdate(
        alexUser._id,
        { $addToSet: { households: household._id } }
      );
      
      console.log('✅ Usuario y household creados');
    } else {
      console.log('✅ Usuario alex@alex.com ya existe');
    }
    
    await mongoose.connection.close();
    
    // 1. Test de Login
    console.log('\n🔐 Test 1: Login con alex@alex.com...');
    
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'alex@alex.com',
      password: 'password123'
    });
    
    if (loginResponse.data.success) {
      console.log('✅ Login exitoso');
      console.log('- Token recibido:', loginResponse.data.token ? 'Sí' : 'No');
      console.log('- Usuario:', loginResponse.data.data.user.username);
    } else {
      console.log('❌ Login falló');
      return;
    }
    
    const token = loginResponse.data.token;
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    
    // 2. Test de consulta de households
    console.log('\n🏠 Test 2: Consultando households del usuario...');
    
    const householdsResponse = await axios.get(`${API_BASE}/households`, { headers });
    
    console.log('Respuesta de la API:');
    console.log('- Success:', householdsResponse.data.success);
    console.log('- Count:', householdsResponse.data.count);
    console.log('- Households:', householdsResponse.data.data.households.length);
    
    if (householdsResponse.data.data.households.length > 0) {
      console.log('\n📋 Households encontradas:');
      householdsResponse.data.data.households.forEach((hh, index) => {
        console.log(`${index + 1}. ${hh.name}`);
        console.log(`   - ID: ${hh._id}`);
        console.log(`   - Owner: ${hh.owner?.username}`);
        console.log(`   - Members: ${hh.members?.length}`);
      });
      
      console.log('\n✅ ¡El usuario alex@alex.com SÍ tiene households asignadas!');
    } else {
      console.log('\n❌ El usuario alex@alex.com NO tiene households asignadas');
      console.log('Esto indica que hay un problema con la consulta o los datos');
    }
    
    // 3. Test de información del usuario
    console.log('\n👤 Test 3: Información del usuario...');
    
    const userResponse = await axios.get(`${API_BASE}/auth/me`, { headers });
    
    if (userResponse.data.success) {
      console.log('✅ Información del usuario obtenida:');
      console.log('- Username:', userResponse.data.data.user.username);
      console.log('- Email:', userResponse.data.data.user.email);
      console.log('- Households array:', userResponse.data.data.user.households);
    }
    
    console.log('\n🎉 Todas las pruebas de API completadas');
    
  } catch (error) {
    console.error('❌ Error durante las pruebas de API:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
    console.error('Stack:', error.stack);
  }
}

// Ejecutar las pruebas
testAlexAPI();