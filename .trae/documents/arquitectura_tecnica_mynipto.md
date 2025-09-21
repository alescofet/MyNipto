# MyNipto - Documento de Arquitectura Técnica

## 1. Diseño de Arquitectura

```mermaid
graph TD
    A[Dispositivo Móvil/Navegador] --> B[Aplicación Angular + Cordova]
    B --> C[API REST NodeJS]
    C --> D[Base de Datos MongoDB]
    C --> E[Sistema de Autenticación JWT]
    
    subgraph "Capa Frontend"
        B
        F[Componentes Angular]
        G[Servicios Angular]
        H[SCSS Styling]
    end
    
    subgraph "Capa Backend"
        C
        I[Express.js Server]
        J[Middleware de Autenticación]
        K[Controladores de API]
    end
    
    subgraph "Capa de Datos"
        D
        L[Colecciones MongoDB]
    end
    
    subgraph "Capa de Despliegue"
        M[Cordova Build]
        N[Aplicación Móvil Nativa]
    end
    
    B --> F
    B --> G
    B --> H
    C --> I
    C --> J
    C --> K
    D --> L
    B --> M
    M --> N
```

## 2. Descripción de Tecnologías

* Frontend: Angular@17 + TypeScript + SCSS + Angular Material

* Backend: Node.js@20 + Express.js@4 + JWT Authentication

* Base de Datos: MongoDB@7 + Mongoose ODM

* Aplicación Móvil: Apache Cordova@12

* Librerías adicionales: Angular Router, Angular Forms, Chart.js, Date-fns, Angular Material Icons

## 3. Definiciones de Rutas

| Ruta          | Propósito                                                       |
| ------------- | --------------------------------------------------------------- |
| /             | Página de inicio con dashboard principal y resumen de tareas    |
| /calendar     | Vista de calendario completa con gestión de tareas diarias      |
| /tasks        | Lista y gestión completa de tareas con creación y edición       |
| /history      | Historial de tareas completadas con estadísticas de rendimiento |
| /stats        | Estadísticas, ranking de puntos y sistema de recompensas        |
| /settings     | Configuración de usuarios, puntos y notificaciones              |
| /login        | Página de autenticación de usuarios                             |
| /signup       | Página de registro de nuevos usuarios                           |
| /invite/:code | Página para unirse a un hogar mediante código de invitación     |
| /onboarding   | Página de configuración inicial para nuevos usuarios            |

## 4. Definiciones de API

### 4.1 API Principal

**Autenticación de usuarios**

```
POST /api/auth/register
```

Request:

| Nombre del Parámetro | Tipo de Parámetro | Es Requerido | Descripción                       |
| -------------------- | ----------------- | ------------ | --------------------------------- |
| email                | string            | true         | Email del usuario                 |
| password             | string            | true         | Contraseña del usuario            |
| name                 | string            | true         | Nombre completo del usuario       |
| inviteCode           | string            | false        | Código de invitación del hogar    |

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción                    |
| -------------------- | ----------------- | ------------------------------ |
| success              | boolean           | Estado de la operación         |
| token                | string            | Token JWT de autenticación     |
| user                 | object            | Información del usuario creado |

Ejemplo:

```json
{
  "email": "usuario@ejemplo.com",
  "password": "contraseña123",
  "name": "Juan Pérez",
  "inviteCode": "DEMO123"
}
```

**Inicio de sesión**

```
POST /api/auth/login
```

Request:

| Nombre del Parámetro | Tipo de Parámetro | Es Requerido | Descripción            |
| -------------------- | ----------------- | ------------ | ---------------------- |
| email                | string            | true         | Email del usuario      |
| password             | string            | true         | Contraseña del usuario |

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción                |
| -------------------- | ----------------- | -------------------------- |
| success              | boolean           | Estado de la operación     |
| token                | string            | Token JWT de autenticación |
| user                 | object            | Información del usuario    |

**Gestión de tareas**

```
POST /api/tasks
```

Request:

| Nombre del Parámetro | Tipo de Parámetro | Es Requerido | Descripción                     |
| -------------------- | ----------------- | ------------ | ------------------------------- |
| title                | string            | true         | Título de la tarea              |
| description          | string            | false        | Descripción detallada           |
| points               | number            | true         | Puntos asignados a la tarea     |
| intervalDays         | number            | true         | Intervalo de repetición en días |
| room                 | string            | false        | Habitación asignada             |
| emoji                | string            | false        | Emoji representativo            |
| assignedTo           | string            | false        | ID del usuario asignado         |
| assignmentType       | string            | false        | Tipo de asignación (fixed/rotating/anyone) |

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción          |
| -------------------- | ----------------- | -------------------- |
| success              | boolean           | Estado de la operación |
| task                 | object            | Datos de la tarea creada |
| _id                  | string            | ID único de la tarea |
| createdAt            | date              | Fecha de creación    |
| householdId          | string            | ID del hogar         |

```
GET /api/tasks/:householdId
```

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción               |
| -------------------- | ----------------- | ------------------------- |
| success              | boolean           | Estado de la operación    |
| tasks                | array             | Lista de tareas del hogar |

**Completar tarea**

```
POST /api/tasks/:taskId/complete
```

Request:

| Nombre del Parámetro | Tipo de Parámetro | Es Requerido | Descripción                  |
| -------------------- | ----------------- | ------------ | ---------------------------- |
| completedAt          | date              | true         | Fecha y hora de completación |
| scheduledFor         | date              | true         | Fecha programada original    |
| notes                | string            | false        | Notas adicionales            |
| isRescheduled        | boolean           | false        | Si la tarea fue reprogramada |

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción                |
| -------------------- | ----------------- | -------------------------- |
| success              | boolean           | Estado de la operación     |
| completion           | object            | Datos de la completación   |
| pointsEarned         | number            | Puntos ganados             |
| nextScheduled        | date              | Próxima fecha programada   |

**Obtener historial de tareas**

```
GET /api/tasks/history/:householdId
```

Query Parameters:

| Nombre del Parámetro | Tipo de Parámetro | Es Requerido | Descripción                    |
| -------------------- | ----------------- | ------------ | ------------------------------ |
| userId               | string            | false        | Filtrar por usuario específico |
| startDate            | date              | false        | Fecha de inicio del rango      |
| endDate              | date              | false        | Fecha de fin del rango         |
| limit                | number            | false        | Límite de resultados           |

Response:

| Nombre del Parámetro | Tipo de Parámetro | Descripción                     |
| -------------------- | ----------------- | ------------------------------- |
| success              | boolean           | Estado de la operación          |
| completions          | array             | Lista de tareas completadas     |
| totalPoints          | object            | Puntos totales por usuario      |

## 5. Arquitectura del Servidor

```mermaid
graph TD
    A[Cliente Angular] --> B[Middleware de Autenticación]
    B --> C[Controladores de Rutas]
    C --> D[Servicios de Negocio]
    D --> E[Modelos de Mongoose]
    E --> F[(Base de Datos MongoDB)]
    
    subgraph "Servidor Express.js"
        B
        C
        D
        G[Middleware de Validación]
        H[Middleware de Errores]
        I[Middleware de CORS]
    end
    
    subgraph "Capa de Datos"
        E
        F
    end
```

## 6. Modelo de Datos

### 6.1 Definición del Modelo de Datos

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ USERS : contains
    HOUSEHOLDS ||--o{ TASKS : has
    USERS ||--o{ TASK_COMPLETIONS : completes
    TASKS ||--o{ TASK_COMPLETIONS : generates
    HOUSEHOLDS ||--o{ REWARDS : tracks
    
    HOUSEHOLDS {
        ObjectId _id PK
        string name
        string inviteCode
        ObjectId createdBy
        array members
        Date createdAt
        Date updatedAt
    }
    
    USERS {
        ObjectId _id PK
        string email
        string name
        string passwordHash
        string avatarUrl
        ObjectId householdId
        string role
        boolean isActive
        Date createdAt
        Date updatedAt
    }
    
    TASKS {
        ObjectId _id PK
        ObjectId householdId FK
        string title
        string description
        number points
        number intervalDays
        string room
        string emoji
        ObjectId assignedTo FK
        string assignmentType
        boolean isActive
        Date nextScheduled
        Date createdAt
        Date updatedAt
    }
    
    TASK_COMPLETIONS {
        ObjectId _id PK
        ObjectId taskId FK
        ObjectId completedBy FK
        Date completedAt
        Date scheduledFor
        string notes
        boolean isRescheduled
        number pointsEarned
        Date createdAt
    }
    
    REWARDS {
        ObjectId _id PK
        ObjectId householdId FK
        string rewardType
        number count
        string reason
        Date createdAt
    }
```

### 6.2 Esquemas de MongoDB con Mongoose

**Esquema de Hogares (Household)**

```javascript
const mongoose = require('mongoose');

const householdSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  inviteCode: {
    type: String,
    required: true,
    unique: true,
    length: 8
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }]
}, {
  timestamps: true
});

// Índices
householdSchema.index({ inviteCode: 1 });
householdSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Household', householdSchema);
```

**Esquema de Usuarios (User)**

```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  passwordHash: {
    type: String,
    required: true
  },
  avatarUrl: {
    type: String,
    default: null
  },
  householdId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    default: null
  },
  role: {
    type: String,
    enum: ['admin', 'member'],
    default: 'member'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Middleware para hashear contraseña
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Método para comparar contraseñas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Índices
userSchema.index({ email: 1 });
userSchema.index({ householdId: 1 });

module.exports = mongoose.model('User', userSchema);
```



**Esquema de Tareas (Task)**

```javascript
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  householdId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  description: {
    type: String,
    maxlength: 500
  },
  points: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  intervalDays: {
    type: Number,
    required: true,
    min: 1,
    default: 7
  },
  room: {
    type: String,
    maxlength: 50
  },
  emoji: {
    type: String,
    maxlength: 10
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  assignmentType: {
    type: String,
    enum: ['fixed', 'rotating', 'anyone'],
    default: 'fixed'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  nextScheduled: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Índices
taskSchema.index({ householdId: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ room: 1 });
taskSchema.index({ nextScheduled: 1 });

module.exports = mongoose.model('Task', taskSchema);
```

**Esquema de Completaciones de Tareas (TaskCompletion)**

```javascript
const mongoose = require('mongoose');

const taskCompletionSchema = new mongoose.Schema({
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  completedAt: {
    type: Date,
    required: true
  },
  scheduledFor: {
    type: Date,
    required: true
  },
  notes: {
    type: String,
    maxlength: 500
  },
  isRescheduled: {
    type: Boolean,
    default: false
  },
  pointsEarned: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

// Índices
taskCompletionSchema.index({ taskId: 1 });
taskCompletionSchema.index({ completedBy: 1 });
taskCompletionSchema.index({ completedAt: -1 });
taskCompletionSchema.index({ scheduledFor: -1 });

module.exports = mongoose.model('TaskCompletion', taskCompletionSchema);
```

**Esquema de Recompensas (Reward)**

```javascript
const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  householdId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true
  },
  rewardType: {
    type: String,
    enum: ['bubble_tea', 'pizza'],
    required: true
  },
  count: {
    type: Number,
    default: 1,
    min: 1
  },
  reason: {
    type: String,
    maxlength: 200
  },
  triggeredBy: {
    type: String,
    required: true // Descripción de qué causó la recompensa
  }
}, {
  timestamps: true
});

// Índices
rewardSchema.index({ householdId: 1 });
rewardSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Reward', rewardSchema);
```

### 6.3 Configuración de Base de Datos

**Conexión a MongoDB**

```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error('Error conectando a MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

**Variables de Entorno (.env)**

```env
MONGODB_URI=mongodb://localhost:27017/mynipto
JWT_SECRET=tu_jwt_secret_muy_seguro
JWT_EXPIRE=7d
NODE_ENV=development
PORT=3000
```
```

