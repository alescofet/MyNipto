const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

// Configurar axios para usar el servidor local
const API_BASE = 'http://localhost:3000/api';

async function testHouseholdOperations() {
  console.log('🏠 Testing Household Operations...');
  
  try {
    // 1. Hacer login con usuario existente o crear uno nuevo
    console.log('1. Intentando login con usuario de prueba...');
    let authResponse;
    try {
      authResponse = await axios.post(`${API_BASE}/auth/login`, {
        email: 'prueba@test.com',
        password: 'password123'
      });
      console.log('✅ Login exitoso');
    } catch (loginError) {
      console.log('Usuario no existe, registrando nuevo usuario...');
      const timestamp = Date.now();
      authResponse = await axios.post(`${API_BASE}/auth/register`, {
        name: 'Usuario Prueba',
        username: `usuarioprueba${timestamp}`,
        email: `prueba${timestamp}@test.com`,
        password: 'password123',
        confirmPassword: 'password123',
        avatar: '🧪'
      });
      console.log('✅ Usuario registrado exitosamente');
    }
    
    const token = authResponse.data.token;
    
    // Configurar headers para las siguientes peticiones
    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };
    
    // 2. Crear un household
    console.log('\n2. Creando household...');
    const householdResponse = await axios.post(`${API_BASE}/households`, {
      name: 'Casa de Prueba',
      description: 'Household creado para testing',
      settings: {
        pointsPerTask: 10,
        allowTaskRescheduling: true,
        weekStartsOn: 1,
        timezone: 'Europe/Madrid'
      }
    }, config);
    
    console.log('Respuesta completa del household:', JSON.stringify(householdResponse.data, null, 2));
    const householdId = householdResponse.data.data._id;
    console.log('✅ Household creado:', householdResponse.data.data.name);
    console.log('ID del household:', householdId);
    
    // 3. Obtener households del usuario
    console.log('\n3. Obteniendo households del usuario...');
    const getUserHouseholdsResponse = await axios.get(`${API_BASE}/households`, config);
    console.log('Respuesta households:', JSON.stringify(getUserHouseholdsResponse.data, null, 2));
    console.log('✅ Households obtenidos:', getUserHouseholdsResponse.data.data?.length || 0);
    
    // 4. Obtener detalles del household
    console.log('\n4. Obteniendo detalles del household...');
    const householdDetailsResponse = await axios.get(`${API_BASE}/households/${householdId}`, config);
    console.log('✅ Detalles del household obtenidos');
    console.log('   - Nombre:', householdDetailsResponse.data.data.name);
    console.log('   - Miembros:', householdDetailsResponse.data.data.members.length);
    
    // 5. Crear una tarea en el household
    console.log('\n5. Creando tarea en el household...');
    const taskResponse = await axios.post(`${API_BASE}/tasks`, {
      title: 'Limpiar cocina',
      description: 'Limpiar toda la cocina',
      category: 'Cocina',
      priority: 'medium',
      estimatedTime: 30,
      household: householdId
    }, config);
    
    console.log('✅ Tarea creada:', taskResponse.data.data.title);
    
    // 6. Obtener tareas del household
    console.log('\n6. Obteniendo tareas del household...');
    const tasksResponse = await axios.get(`${API_BASE}/tasks?household=${householdId}`, config);
    console.log('✅ Tareas obtenidas:', tasksResponse.data.data.length);
    
    console.log('\n🎉 ¡Todas las operaciones de household funcionan correctamente!');
    
  } catch (error) {
    console.error('❌ Error en las pruebas:', error.response?.data || error.message);
    if (error.response?.status) {
      console.error('   Status:', error.response.status);
    }
  }
}

// Ejecutar las pruebas
testHouseholdOperations().then(() => {
  console.log('\n✅ Pruebas completadas');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando pruebas:', error);
  process.exit(1);
});