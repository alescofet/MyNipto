const axios = require('axios');

// Configurar axios para usar el servidor local
const API_BASE = 'http://localhost:3000/api';

async function createUserViaAPI() {
  try {
    console.log('👤 Creando usuario alex@alex.com via API...');
    
    // 1. Intentar registrar el usuario alex@alex.com
    console.log('\n📝 Registrando usuario alex@alex.com...');
    
    try {
      const registerResponse = await axios.post(`${API_BASE}/auth/register`, {
        username: 'alex',
        email: 'alex@alex.com',
        password: 'password123',
        avatar: '👨‍💼'
      });
      
      if (registerResponse.data.success) {
        console.log('✅ Usuario registrado exitosamente');
        console.log('- Username:', registerResponse.data.data.user.username);
        console.log('- Email:', registerResponse.data.data.user.email);
      }
    } catch (registerError) {
      if (registerError.response && registerError.response.status === 400) {
        console.log('ℹ️ Usuario ya existe, continuando con login...');
      } else {
        throw registerError;
      }
    }
    
    // 2. Hacer login
    console.log('\n🔐 Haciendo login con alex@alex.com...');
    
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
    
    // 3. Crear household
    console.log('\n🏠 Creando household "Casa Alex y Nicol"...');
    
    try {
      const householdResponse = await axios.post(`${API_BASE}/households`, {
        name: 'Casa Alex y Nicol',
        description: 'Hogar de Alex y Nicol',
        settings: {
          allowGuestTasks: false,
          requireApproval: false,
          pointsEnabled: true
        }
      }, { headers });
      
      if (householdResponse.data.success) {
        console.log('✅ Household creada exitosamente');
        console.log('- Name:', householdResponse.data.data.household.name);
        console.log('- ID:', householdResponse.data.data.household._id);
        console.log('- Owner:', householdResponse.data.data.household.owner?.username);
      }
    } catch (householdError) {
      if (householdError.response && householdError.response.status === 400) {
        console.log('ℹ️ Household ya existe o error de validación');
        console.log('Error:', householdError.response.data);
      } else {
        throw householdError;
      }
    }
    
    // 4. Consultar households del usuario
    console.log('\n📋 Consultando households del usuario...');
    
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
      
      console.log('\n✅ ¡PROBLEMA RESUELTO! El usuario alex@alex.com SÍ tiene households asignadas!');
    } else {
      console.log('\n❌ El usuario alex@alex.com NO tiene households asignadas');
      console.log('El problema persiste...');
    }
    
    // 5. Información del usuario
    console.log('\n👤 Información del usuario...');
    
    const userResponse = await axios.get(`${API_BASE}/auth/me`, { headers });
    
    if (userResponse.data.success) {
      console.log('✅ Información del usuario:');
      console.log('- Username:', userResponse.data.data.user.username);
      console.log('- Email:', userResponse.data.data.user.email);
      console.log('- Households array:', userResponse.data.data.user.households);
    }
    
    console.log('\n🎉 Proceso completado exitosamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
    console.error('Stack:', error.stack);
  }
}

// Ejecutar el proceso
createUserViaAPI();