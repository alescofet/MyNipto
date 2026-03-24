const axios = require('axios');

const DEFAULT_BASE_URL = 'https://soft-spawn-back-latest.onrender.com/api/mynipto';

const basicTasks = [
  { title: 'Colocar la compra', description: 'Guardar compra en despensa y nevera', points: 11, priority: 'medium', tags: ['hogar', 'compras'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Comprar filtro de la Brita', description: 'Reponer filtro de jarra', points: 6, priority: 'low', tags: ['hogar', 'compras'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Hacer la compra online', description: 'Pedido online semanal', points: 11, priority: 'medium', tags: ['hogar', 'compras'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Ir a comprar', description: 'Compra presencial del hogar', points: 11, priority: 'medium', tags: ['hogar', 'compras'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Limpiar el baño grande', description: 'Baño principal completo', points: 33, priority: 'high', tags: ['hogar', 'bano'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar el baño pequeño', description: 'Baño secundario completo', points: 33, priority: 'high', tags: ['hogar', 'bano'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Cambiar mantel', description: 'Cambiar y ordenar mantel', points: 6, priority: 'low', tags: ['hogar', 'cocina'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Guardar zapatos', description: 'Ordenar zapatos en su sitio', points: 6, priority: 'low', tags: ['hogar', 'dormitorio'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Inflar el puf', description: 'Revisar y ajustar presión', points: 6, priority: 'low', tags: ['hogar', 'salon'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Limpiar enchufes y interruptores', description: 'Limpieza profunda de superficies táctiles', points: 33, priority: 'high', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Limpiar mueble', description: 'Limpieza de mueble principal', points: 22, priority: 'high', tags: ['hogar', 'salon'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar sofá', description: 'Quitar polvo y manchas', points: 11, priority: 'medium', tags: ['hogar', 'salon'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar zapatero', description: 'Orden y limpieza de zapatero', points: 22, priority: 'high', tags: ['hogar', 'salon'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Ordenar el salón', description: 'Recoger y ordenar zona común', points: 6, priority: 'low', tags: ['hogar', 'salon'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Pasar el plumero', description: 'Retirar polvo de superficies', points: 6, priority: 'low', tags: ['hogar', 'limpieza'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Rellenar agua radiadores', description: 'Mantenimiento básico radiadores', points: 11, priority: 'medium', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=MONTHLY' },

  { title: 'Limpiar cubo de basura', description: 'Lavar cubo y desinfectar', points: 6, priority: 'low', tags: ['hogar', 'basura'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Tirar la basura', description: 'Bajar basura del hogar', points: 6, priority: 'low', tags: ['hogar', 'basura'], recurrenceRule: 'FREQ=DAILY' },

  { title: 'Cambiar toallas y trapos cocina', description: 'Renovar textiles de uso diario', points: 6, priority: 'low', tags: ['hogar', 'cocina'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Doblar la ropa', description: 'Doblar ropa limpia', points: 17, priority: 'medium', tags: ['hogar', 'ropa'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Lavar fundas exteriores', description: 'Lavado de fundas decorativas', points: 33, priority: 'high', tags: ['hogar', 'ropa'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Lavar sábanas y toallas', description: 'Lavado de cama y baño', points: 17, priority: 'medium', tags: ['hogar', 'ropa'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar filtro de lavadora 6meses', description: 'Mantenimiento semestral del filtro', points: 11, priority: 'medium', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=MONTHLY;INTERVAL=6' },
  { title: 'Limpiar lavadora', description: 'Ciclo de limpieza de tambor', points: 28, priority: 'high', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Poner una lavadora', description: 'Lanzar lavado de ropa', points: 17, priority: 'medium', tags: ['hogar', 'ropa'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Vaciar la cesta de la ropa sucia', description: 'Clasificar y dejar preparada para lavado', points: 6, priority: 'low', tags: ['hogar', 'ropa'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Aspirar Niro', description: 'Aspirado interior coche Niro', points: 11, priority: 'medium', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Aspirar Peugeot', description: 'Aspirado interior coche Peugeot', points: 11, priority: 'medium', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Hinchar ruedas Niro', description: 'Revisión de presión neumáticos', points: 6, priority: 'low', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Hinchar ruedas Peugeot', description: 'Revisión de presión neumáticos', points: 6, priority: 'low', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Lavar Niro', description: 'Lavado exterior del coche', points: 22, priority: 'high', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Lavar Peugeot', description: 'Lavado exterior del coche', points: 22, priority: 'high', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Llevar/Traer del taller Niro', description: 'Gestión de mantenimiento del coche', points: 11, priority: 'medium', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Llevar/Traer del taller Peugeot', description: 'Gestión de mantenimiento del coche', points: 11, priority: 'medium', tags: ['hogar', 'coche'], recurrenceRule: 'FREQ=MONTHLY' },

  { title: 'Reparar 15 min', description: 'Pequeñas reparaciones del hogar', points: 6, priority: 'low', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Reparar 30 min', description: 'Reparaciones medianas del hogar', points: 17, priority: 'medium', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Reparar 60min', description: 'Reparaciones largas del hogar', points: 33, priority: 'high', tags: ['hogar', 'mantenimiento'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Reponer/rellenar jabón, papel y botes', description: 'Reposición de consumibles', points: 6, priority: 'low', tags: ['hogar', 'bano'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Cambiar agua 🌻', description: 'Cambiar agua de florero', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Cambiar agua 🌿', description: 'Cambiar agua de planta en agua', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Cortar el césped', description: 'Mantenimiento de césped', points: 33, priority: 'high', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Cuidar el jardín', description: 'Mantenimiento general del jardín', points: 33, priority: 'high', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Fertilizar cítricos con abono', description: 'Abonado de cítricos', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Fertilizar plantas con abono', description: 'Abonado general de plantas', points: 28, priority: 'high', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Regar el potus', description: 'Riego de potus', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Regar hierba gatera', description: 'Riego de hierba gatera', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Regar la lengua de suegra', description: 'Riego de sansevieria', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Regar la planta del dinero', description: 'Riego de planta del dinero', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Regar las suculentas', description: 'Riego controlado de suculentas', points: 6, priority: 'low', tags: ['hogar', 'jardin'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Cortar las uñas', description: 'Corte de uñas de los michis', points: 11, priority: 'medium', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Dar lata a los michis', description: 'Lata húmeda para gatos', points: 11, priority: 'medium', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Desparasitación Kai', description: 'Tratamiento antiparasitario Kai', points: 11, priority: 'medium', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Desparasitación Oshi', description: 'Tratamiento antiparasitario Oshi', points: 11, priority: 'medium', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Lavar areneros', description: 'Lavado profundo de areneros', points: 22, priority: 'high', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Lavar camas', description: 'Lavado de camas de los gatos', points: 33, priority: 'high', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Limpiar areneros', description: 'Limpieza diaria de areneros', points: 6, priority: 'low', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=DAILY' },
  { title: 'Limpiar comedero', description: 'Limpieza de comedero', points: 11, priority: 'medium', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar esterilla del agua', description: 'Limpieza de esterilla del bebedero', points: 6, priority: 'low', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Limpiar rascadores', description: 'Limpieza de rascadores', points: 22, priority: 'high', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Limpiar sábanas y toallas de los michis', description: 'Textiles de uso de los gatos', points: 22, priority: 'high', tags: ['hogar', 'gatos'], recurrenceRule: 'FREQ=WEEKLY' },

  { title: 'Cambiar las sábanas', description: 'Cambio de sábanas de cama', points: 22, priority: 'high', tags: ['hogar', 'dormitorio'], recurrenceRule: 'FREQ=WEEKLY' },
  { title: 'Hacer la cama', description: 'Hacer la cama diaria', points: 6, priority: 'low', tags: ['hogar', 'dormitorio'], recurrenceRule: 'FREQ=DAILY' },
  { title: 'Limpiar colchón', description: 'Limpieza profunda del colchón', points: 33, priority: 'high', tags: ['hogar', 'dormitorio'], recurrenceRule: 'FREQ=MONTHLY' },
  { title: 'Ordenar habitación', description: 'Orden general de habitación', points: 11, priority: 'medium', tags: ['hogar', 'dormitorio'], recurrenceRule: 'FREQ=WEEKLY' }
];

function getArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function seedBasicTasks() {
  const baseUrl = getArg('--base-url') || process.env.MYNIPTO_API_URL || DEFAULT_BASE_URL;
  const token = getArg('--token') || process.env.MYNIPTO_TOKEN;
  const householdId = getArg('--household') || process.env.MYNIPTO_HOUSEHOLD_ID;
  const assignedTo = getArg('--assigned-to') || process.env.MYNIPTO_ASSIGNED_TO;
  const dueDate = getArg('--due-date') || process.env.MYNIPTO_DUE_DATE;

  if (!token || !householdId) {
    console.error('Faltan parámetros requeridos.');
    console.error('Uso: node scripts/seed-basic-tasks.js --token <TOKEN> --household <HOUSEHOLD_ID>');
    console.error('Opcional: --assigned-to <SUPABASE_ID> --due-date <ISO_DATE> --base-url <URL>');
    process.exit(1);
  }

  const client = axios.create({
    baseURL: baseUrl,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Supabase-Project': 'mynipto'
    }
  });

  try {
    const existingResponse = await client.get(`/households/${householdId}/tasks`);
    const existingData = existingResponse.data;
    const existingList = Array.isArray(existingData?.data)
      ? existingData.data
      : Array.isArray(existingData)
        ? existingData
        : [];

    const existingTitles = new Set(
      existingList
        .map((task) => (task?.title || task?.name || '').toString().trim().toLowerCase())
        .filter(Boolean)
    );

    const tasksToCreate = basicTasks.filter((task) => !existingTitles.has(task.title.toLowerCase()));

    if (tasksToCreate.length === 0) {
      console.log('No hay tareas nuevas para crear. Ya existen todas las básicas.');
      return;
    }

    let created = 0;
    for (const task of tasksToCreate) {
      const payload = {
        title: task.title,
        description: task.description,
        points: task.points,
        priority: task.priority,
        tags: task.tags,
        recurrenceRule: task.recurrenceRule
      };
      if (assignedTo) payload.assignedTo = assignedTo;
      if (dueDate) payload.dueDate = dueDate;

      await client.post(`/households/${householdId}/tasks`, payload);
      created += 1;
      console.log(`Creada: ${task.title}`);
    }

    console.log(`Completado. Tareas creadas: ${created}`);
  } catch (error) {
    const status = error?.response?.status;
    const data = error?.response?.data;
    console.error('Error al generar tareas básicas');
    if (status) console.error('HTTP status:', status);
    if (data) console.error('Respuesta:', JSON.stringify(data, null, 2));
    else console.error('Mensaje:', error.message);
    process.exit(1);
  }
}

seedBasicTasks();
