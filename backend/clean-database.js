const mongoose = require('mongoose');
const User = require('./models/User');
const Household = require('./models/Household');
const Task = require('./models/Task');
const TaskCompletion = require('./models/TaskCompletion');
const { connectDB } = require('./config/database');
require('dotenv').config();

async function cleanDatabase() {
  try {
    console.log('🧹 Iniciando limpieza de la base de datos...');
    
    // Conectar a la base de datos
    await connectDB();
    
    // Limpiar todas las colecciones
    console.log('🗑️ Eliminando TaskCompletions...');
    await TaskCompletion.deleteMany({});
    
    console.log('🗑️ Eliminando Tasks...');
    await Task.deleteMany({});
    
    console.log('🗑️ Eliminando Households...');
    await Household.deleteMany({});
    
    console.log('🗑️ Eliminando Users...');
    await User.deleteMany({});
    
    console.log('✅ Base de datos limpiada exitosamente');
    
    // Mostrar estadísticas
    const userCount = await User.countDocuments();
    const householdCount = await Household.countDocuments();
    const taskCount = await Task.countDocuments();
    const completionCount = await TaskCompletion.countDocuments();
    
    console.log('📊 Estadísticas después de la limpieza:');
    console.log(`   - Usuarios: ${userCount}`);
    console.log(`   - Households: ${householdCount}`);
    console.log(`   - Tareas: ${taskCount}`);
    console.log(`   - Completaciones: ${completionCount}`);
    
  } catch (error) {
    console.error('❌ Error durante la limpieza:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    mongoose.connection.close();
  }
}

cleanDatabase();