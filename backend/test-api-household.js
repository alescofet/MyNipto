const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const { connectDB } = require('./config/database');
require('dotenv').config();

// Configurar axios para usar el servidor local
const API_BASE = 'http://localhost:5000/api';

async function testHouseholdAPI() {
  try {
    console.log('🧪 Iniciando pruebas de API de households...');
    
    // Conectar a la base de datos
    await connectDB();
    
    // Test 1: Obtener usuario de prueba
    console.log('\n📝 Test 1: Preparando usuario de prueba...');
    let testUser = await User.findOne({ username: 'testuser' });
    
    if (!testUser) {
      testUser = await User.create({
        username: `apitest_${Date.now()}`,
        email: `apitest_${Date.now()}@example.com`,
        password: 'password123'
      });
      console.log(`✅ Usuario creado: ${testUser.username}`);
    } else {
      console.log(`✅ Usuario encontrado: ${testUser.username}`);
      // Limpiar households existentes
      await User.findByIdAndUpdate(testUser._id, { $set: { households: [] } });
      await Household.deleteMany({ owner: testUser._id });
      console.log('🧹 Datos del usuario limpiados');
    }
    
    // Test 2: Registrar/Login para obtener token
    console.log('\n📝 Test 2: Obteniendo token de autenticación...');
    let authToken;
    
    try {
      // Intentar login
      const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
        email: testUser.email,
        password: 'password123'
      });
      authToken = loginResponse.data.token;
      console.log('✅ Login exitoso');
    } catch (loginError) {
      // Si falla el login, registrar nuevo usuario
      const registerResponse = await axios.post(`${API_BASE}/auth/register`, {
        username: `apitest_${Date.now()}`,
        email: `apitest_${Date.now()}@example.com`,
        password: 'password123'
      });
      authToken = registerResponse.data.token;
      console.log('✅ Registro exitoso');
    }
    
    const headers = { Authorization: `Bearer ${authToken}` };
    
    // Test 3: Crear household válido
    console.log('\n📝 Test 3: Creando household a través de API...');
    const householdData = {
      name: 'API Test Household',
      description: 'Household creado via API',
      settings: { theme: 'light' }
    };
    
    const createResponse = await axios.post(
      `${API_BASE}/households`,
      householdData,
      { headers }
    );
    
    console.log(`✅ Household creado: ${createResponse.data.data.household.name}`);
    console.log(`📊 Status: ${createResponse.status}`);
    console.log(`🆔 ID: ${createResponse.data.data.household._id}`);
    
    // Test 4: Verificar que el household se asignó al usuario
    console.log('\n📝 Test 4: Verificando asignación automática...');
    const householdsResponse = await axios.get(`${API_BASE}/households`, { headers });
    
    console.log(`✅ Households del usuario: ${householdsResponse.data.count}`);
    console.log(`🔍 Household encontrado: ${householdsResponse.data.data.households.length > 0}`);
    
    if (householdsResponse.data.data.households.length > 0) {
      const household = householdsResponse.data.data.households[0];
      console.log(`   - Nombre: ${household.name}`);
      console.log(`   - Miembros: ${household.members.length}`);
      console.log(`   - Es propietario: ${household.members[0].role === 'owner'}`);
    }
    
    // Test 5: Probar validaciones de la API
    console.log('\n📝 Test 5: Probando validaciones de API...');
    
    try {
      await axios.post(
        `${API_BASE}/households`,
        { name: '' }, // Nombre vacío
        { headers }
      );
      console.log('❌ Error: Debería haber fallado con nombre vacío');
    } catch (error) {
      console.log(`✅ Validación correcta: ${error.response.data.error.message}`);
    }
    
    try {
      await axios.post(
        `${API_BASE}/households`,
        { name: 'a'.repeat(101) }, // Nombre muy largo
        { headers }
      );
      console.log('❌ Error: Debería haber fallado con nombre muy largo');
    } catch (error) {
      console.log(`✅ Validación correcta: ${error.response.data.error.message}`);
    }
    
    // Test 6: Crear múltiples households
    console.log('\n📝 Test 6: Creando múltiples households...');
    for (let i = 1; i <= 3; i++) {
      const response = await axios.post(
        `${API_BASE}/households`,
        {
          name: `API Multi Household ${i}`,
          description: `Household múltiple ${i} via API`
        },
        { headers }
      );
      console.log(`✅ Household ${i} creado: ${response.data.data.household._id}`);
    }
    
    // Verificar total final
    const finalResponse = await axios.get(`${API_BASE}/households`, { headers });
    console.log(`📊 Total final de households: ${finalResponse.data.count}`);
    
    console.log('\n✅ Todas las pruebas de API completadas exitosamente');
    
  } catch (error) {
    console.error('❌ Error durante las pruebas de API:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    console.error('Stack:', error.stack);
  } finally {
    mongoose.connection.close();
  }
}

// Verificar si el servidor está corriendo
async function checkServer() {
  try {
    await axios.get(`${API_BASE}/auth/test`);
    return true;
  } catch (error) {
    return false;
  }
}

// Ejecutar pruebas
async function runTests() {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('⚠️  El servidor no está corriendo en http://localhost:5000');
    console.log('   Por favor, inicia el servidor con: npm run dev');
    return;
  }
  
  await testHouseholdAPI();
}

runTests();