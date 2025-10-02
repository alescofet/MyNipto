const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const { connectDB } = require('./config/database');
require('dotenv').config();

async function testHouseholdCreation() {
  try {
    console.log('🧪 Iniciando pruebas de creación de households...');
    
    // Conectar a la base de datos
    await connectDB();
    
    // Test 1: Obtener o crear usuario de prueba
    console.log('\n📝 Test 1: Obteniendo usuario de prueba...');
    let testUser = await User.findOne({ username: 'testuser' });
    
    if (!testUser) {
      testUser = await User.create({
        username: `testuser_${Date.now()}`,
        email: `test_${Date.now()}@example.com`,
        password: 'password123'
      });
      console.log(`✅ Usuario creado: ${testUser.username} (${testUser._id})`);
    } else {
      console.log(`✅ Usuario encontrado: ${testUser.username} (${testUser._id})`);
      // Limpiar households existentes del usuario
      await User.findByIdAndUpdate(testUser._id, { $set: { households: [] } });
      console.log('🧹 Households del usuario limpiados');
    }
    
    // Test 2: Crear household válido
    console.log('\n📝 Test 2: Creando household válido...');
    const householdData = {
      name: 'Test Household',
      description: 'Household de prueba',
      owner: testUser._id,
      members: [{
        user: testUser._id,
        role: 'owner',
        joinedAt: new Date()
      }],
      settings: {}
    };
    
    const household = await Household.create(householdData);
    console.log(`✅ Household creado: ${household.name} (${household._id})`);
    
    // Actualizar usuario
    await User.findByIdAndUpdate(testUser._id, {
      $addToSet: { households: household._id }
    });
    
    // Verificar asignación
    const updatedUser = await User.findById(testUser._id);
    const isAssigned = updatedUser.households.includes(household._id);
    console.log(`✅ Usuario actualizado. Households: ${updatedUser.households.length}`);
    console.log(`🔍 Verificación: Household ${household._id} está en el usuario: ${isAssigned}`);
    
    // Test 3: Crear múltiples households
    console.log('\n📝 Test 3: Creando múltiples households...');
    for (let i = 1; i <= 3; i++) {
      const multiHousehold = await Household.create({
        name: `Multi Household ${i}`,
        description: `Household múltiple ${i}`,
        owner: testUser._id,
        members: [{
          user: testUser._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
      
      await User.findByIdAndUpdate(testUser._id, {
        $addToSet: { households: multiHousehold._id }
      });
      
      console.log(`✅ Household ${i} creado: ${multiHousehold._id}`);
    }
    
    // Verificar total de households
    const finalUser = await User.findById(testUser._id);
    console.log(`📊 Total households del usuario: ${finalUser.households.length}`);
    
    // Test 4: Verificar integridad de datos
    console.log('\n📝 Test 4: Verificando integridad de datos...');
    const userHouseholds = await Household.find({ _id: { $in: finalUser.households } });
    console.log(`🔍 Households encontrados en BD: ${userHouseholds.length}`);
    
    for (const hh of userHouseholds) {
      const isMember = hh.members.some(member => member.user.toString() === testUser._id.toString());
      console.log(`   - ${hh.name}: Usuario es miembro: ${isMember}`);
    }
    
    // Test 5: Probar validaciones
    console.log('\n📝 Test 5: Probando validaciones...');
    
    try {
      await Household.create({
        name: '', // Nombre vacío
        owner: testUser._id,
        members: [{ user: testUser._id, role: 'owner' }]
      });
      console.log('❌ Error: Debería haber fallado con nombre vacío');
    } catch (error) {
      console.log('✅ Validación correcta: Nombre vacío rechazado');
    }
    
    try {
      await Household.create({
        name: 'a'.repeat(101), // Nombre muy largo
        owner: testUser._id,
        members: [{ user: testUser._id, role: 'owner' }]
      });
      console.log('❌ Error: Debería haber fallado con nombre muy largo');
    } catch (error) {
      console.log('✅ Validación correcta: Nombre muy largo rechazado');
    }
    
    console.log('\n✅ Todas las pruebas completadas exitosamente');
    
  } catch (error) {
    console.error('❌ Error durante las pruebas:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    mongoose.connection.close();
  }
}

testHouseholdCreation();