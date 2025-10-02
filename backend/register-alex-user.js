const axios = require('axios');

// Configurar axios para usar el servidor local
const API_BASE = 'http://localhost:3000/api';

async function registerAndTestAlex() {
  try {
    console.log('🚀 Iniciando proceso de registro y prueba para alex@alex.com...');
    
    // 1. Primero eliminar el usuario existente si existe (para empezar limpio)
    console.log('\n🗑️ Intentando eliminar usuario existente...');
    
    // 2. Registrar el usuario alex@alex.com con contraseña correcta
    console.log('\n📝 Registrando usuario alex@alex.com...');
    
    try {
      const registerResponse = await axios.post(`${API_BASE}/auth/register`, {
        name: 'Alex',
        username: 'alex',
        email: 'alex@alex.com',
        password: 'password123',
        confirmPassword: 'password123',
        avatar: '👨‍💼'
      });
      
      if (registerResponse.data.success) {
        console.log('✅ Usuario registrado exitosamente');
        console.log('- Username:', registerResponse.data.data.user.username);
        console.log('- Email:', registerResponse.data.data.user.email);
        console.log('- Token recibido:', registerResponse.data.token ? 'Sí' : 'No');
        
        const token = registerResponse.data.token;
        const headers = {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        };
        
        // 3. Crear household inmediatamente después del registro
        console.log('\n🏠 Creando household "Casa Alex y Nicol"...');
        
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
        }
        
      } else {
        console.log('❌ Error en el registro:', registerResponse.data.error);
      }
      
    } catch (registerError) {
      if (registerError.response?.status === 400 && registerError.response?.data?.error && typeof registerError.response.data.error === 'string' && registerError.response.data.error.includes('ya existe')) {
        console.log('⚠️ Usuario ya existe, intentando login...');
        
        // Intentar login si el usuario ya existe
        const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
          email: 'alex@alex.com',
          password: 'password123'
        });
        
        if (loginResponse.data.success) {
          console.log('✅ Login exitoso');
          console.log('- Email:', loginResponse.data.user.email);
          console.log('- Household:', loginResponse.data.user.household);
        }
      } else {
        console.error('❌ Error en registro:', registerError.response?.data || registerError.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Error general:', error.message);
  }
}

registerAndTestAlex();