# MyNipto - Documento de Arquitectura Técnica Empresarial

## Resumen Ejecutivo Técnico

MyNipto implementa una arquitectura moderna de microservicios híbrida con enfoque cloud-native, diseñada para escalabilidad horizontal, alta disponibilidad y rendimiento óptimo. La plataforma utiliza tecnologías de vanguardia incluyendo Node.js, Angular, MongoDB Atlas, y Apache Cordova, con patrones de diseño enterprise-grade para soportar hasta 100,000 usuarios concurrentes.

**Arquitectura Clave:** Aplicación web progresiva (PWA) con aplicación móvil híbrida, API REST robusta, base de datos NoSQL distribuida, y infraestructura cloud con CI/CD automatizado.

**Principios Arquitectónicos:** Escalabilidad, seguridad por diseño, observabilidad completa, tolerancia a fallos, y experiencia de usuario consistente multiplataforma.

## 1. Arquitectura del Sistema

### 1.1 Diagrama de Arquitectura General

```mermaid
graph TB
    subgraph "Cliente Layer"
        A[Navegador Web]
        B[Aplicación Móvil iOS/Android]
        C[Progressive Web App]
    end
    
    subgraph "CDN & Load Balancer"
        D[CloudFlare CDN]
        E[Load Balancer]
    end
    
    subgraph "API Gateway Layer"
        F[API Gateway]
        G[Rate Limiting]
        H[Authentication Service]
    end
    
    subgraph "Application Layer"
        I[Node.js API Server]
        J[WebSocket Server]
        K[Background Jobs]
        L[Notification Service]
    end
    
    subgraph "Data Layer"
        M[(MongoDB Atlas)]
        N[(Redis Cache)]
        O[(File Storage S3)]
    end
    
    subgraph "External Services"
        P[Email Service]
        Q[Push Notifications]
        R[Analytics Service]
    end
    
    subgraph "Monitoring & Logging"
        S[Application Monitoring]
        T[Error Tracking]
        U[Log Aggregation]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    E --> F
    F --> G
    F --> H
    G --> I
    H --> I
    I --> J
    I --> K
    I --> L
    I --> M
    I --> N
    I --> O
    L --> P
    L --> Q
    I --> R
    I --> S
    I --> T
    I --> U
```

### 1.2 Arquitectura de Microservicios

```mermaid
graph TD
    subgraph "Frontend Services"
        A[Angular Web App]
        B[Cordova Mobile App]
        C[PWA Service Worker]
    end
    
    subgraph "API Services"
        D[Authentication Service]
        E[User Management Service]
        F[Household Service]
        G[Task Management Service]
        H[Notification Service]
        I[Analytics Service]
    end
    
    subgraph "Data Services"
        J[User Data Store]
        K[Task Data Store]
        L[Analytics Data Store]
        M[Session Store]
    end
    
    subgraph "Infrastructure Services"
        N[File Upload Service]
        O[Email Service]
        P[Push Notification Service]
        Q[Caching Service]
    end
    
    A --> D
    A --> E
    A --> F
    A --> G
    B --> D
    B --> E
    B --> F
    B --> G
    
    D --> J
    D --> M
    E --> J
    F --> K
    G --> K
    H --> P
    I --> L
    
    E --> N
    H --> O
    G --> Q
```

## 2. Stack Tecnológico Detallado

### 2.1 Frontend Technologies

| Componente | Tecnología | Versión | Justificación Técnica |
|------------|------------|---------|----------------------|
| **Framework Principal** | Angular | 16.2.x | TypeScript nativo, arquitectura modular, ecosystem maduro |
| **UI Component Library** | Angular Material | 16.2.x | Componentes accesibles, theming avanzado, mobile-first |
| **State Management** | NgRx | 16.x | Gestión de estado predecible, DevTools, middleware |
| **HTTP Client** | Angular HttpClient | 16.2.x | Interceptors, retry logic, error handling |
| **Routing** | Angular Router | 16.2.x | Lazy loading, guards, resolvers |
| **Forms** | Angular Reactive Forms | 16.2.x | Validación robusta, control granular |
| **Styling** | SCSS + Tailwind CSS | 3.x | Utility-first, responsive design, custom theming |
| **Build Tool** | Angular CLI + Webpack | 16.2.x | Optimización automática, tree shaking, code splitting |
| **Testing** | Jasmine + Karma | Latest | Unit testing, integration testing |
| **Mobile Framework** | Apache Cordova | 12.x | Acceso nativo, plugins ecosystem |

#### Paleta de Colores y Accesibilidad (App Settings)

Esta sección define los tokens de color y lineamientos de accesibilidad usados en la sección `app-settings`, asegurando legibilidad, coherencia visual con la aplicación y cumplimiento WCAG 2.1 AA.

Tokens globales definidos en `src/styles.scss`:
- `--color-primary`: color principal de la marca y estados interactivos.
- `--color-accent`: color acento secundario.
- `--settings-bg-start`, `--settings-bg-end`: gradiente de fondo para el contenedor de Settings (oscuro, no puro negro).
- `--settings-surface`, `--settings-surface-alt`: superficies oscuras para tarjetas y paneles.
- `--settings-text-primary`: texto principal, contraste ≥ 4.5:1.
- `--settings-text-secondary`: texto secundario, contraste ≥ 3:1.
- `--settings-border`: borde sutil para separar superficies (12% de opacidad en tema oscuro).

Modos de tema:
- `:root` define el modo oscuro por defecto (sin usar #000 puro).
- `body.light-theme` redefine los tokens para modo claro, manteniendo suficientes contrastes.
- `body.dark-theme` puede ajustar el `--color-primary` si es necesario.

Lineamientos de accesibilidad (WCAG 2.1 AA):
- Texto normal: contraste mínimo 4.5:1 sobre las superficies (`--settings-text-primary`).
- Texto grande (≥ 18.66px o 14px bold): mínimo 3:1.
- Controles y estados: foco y activos usan `--color-primary`; bordes y divisores usan `--settings-border`.
- Evitar textos sobre gradientes saturados; usar superficies (`--settings-surface*`).

Uso en `app-settings` (SCSS de componente):
- Contenedor: gradiente de fondo con `--settings-bg-start` → `--settings-bg-end`; color de texto `--settings-text-primary`.
- Header y tabs: superficies con `--settings-surface`, bordes `--settings-border`, labels activos en `--color-primary`.
- Tarjetas y secciones: `--settings-surface` y `--settings-surface-alt`, textos con `--settings-text-*`.
- Elementos interactivos: hover con alpha de `--color-primary` (ej. `rgba(25,118,210,0.12)`), estados activos con `--color-primary`.
- Formularios (Material MDC): bordes y labels con `--settings-border` / `--settings-text-secondary`; foco con `--color-primary`.

Notas de implementación:
- Cambios aplicados únicamente en `app-settings` para minimizar impacto fuera de la sección.
- Los tokens permiten extender el esquema a otras vistas sin romper estilos existentes.

Verificación visual multipantalla:
- Validar a 1440×900, 1024×768, 768×1024, 480×800.
- Comprobar legibilidad de títulos, subtítulos, labels y cuerpo, y foco visible en inputs y selects.

### 2.2 Backend Technologies

| Componente | Tecnología | Versión | Justificación Técnica |
|------------|------------|---------|----------------------|
| **Runtime** | Node.js | 20.11.x LTS | Performance V8, async I/O, ecosystem npm |
| **Framework** | Express.js | 4.18.x | Middleware ecosystem, routing flexible |
| **Database ODM** | Mongoose | 7.5.x | Schema validation, middleware, population |
| **Authentication** | JWT + bcryptjs | 9.0.x / 2.4.x | Stateless auth, secure hashing |
| **Validation** | Joi + express-validator | 18.x / 7.x | Schema validation, sanitization |
| **Security** | Helmet + CORS | 7.x / 2.8.x | Security headers, CORS policy |
| **Rate Limiting** | express-rate-limit | 6.10.x | DDoS protection, API throttling |
| **Logging** | Winston | 3.17.x | Structured logging, multiple transports |
| **Caching** | memory-cache | 0.2.x | In-memory caching, performance |
| **File Upload** | Multer | 1.4.x | Multipart handling, file validation |
| **Email** | Nodemailer | 6.9.x | SMTP support, template engine |
| **Cron Jobs** | node-cron | 2.4.x | Scheduled tasks, background jobs |
| **Testing** | Jest + Supertest | 29.x / 6.x | Unit testing, API testing |

### 2.3 Database & Infrastructure

| Componente | Tecnología | Configuración | Justificación |
|------------|------------|---------------|---------------|
| **Primary Database** | MongoDB Atlas | M10 Cluster (Replica Set) | Escalabilidad horizontal, alta disponibilidad |
| **Caching Layer** | Redis Cloud | 1GB Memory | Performance, session storage |
| **File Storage** | AWS S3 | Standard IA | Durabilidad 99.999999999%, CDN integration |
| **CDN** | CloudFlare | Pro Plan | Global edge locations, DDoS protection |
| **Hosting** | Vercel / Railway | Production tier | Serverless functions, auto-scaling |
| **Monitoring** | DataDog / New Relic | APM + Infrastructure | Observabilidad completa, alerting |
| **Error Tracking** | Sentry | Performance + Error | Real-time error tracking, performance monitoring |

## 3. Definiciones de API Empresarial

### 3.1 Arquitectura de API

**Principios de Diseño:**
- RESTful design con recursos bien definidos
- Versionado semántico (v1, v2)
- Paginación estándar para colecciones
- Rate limiting por usuario y endpoint
- Documentación OpenAPI 3.0
- Validación de entrada robusta
- Respuestas consistentes con códigos HTTP estándar

**Estructura de Respuesta Estándar:**
```typescript
interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    pagination?: PaginationMeta;
    timestamp: string;
    requestId: string;
  };
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
```

### 3.2 Endpoints de Autenticación

#### Registro de Usuario
```
POST /api/v1/auth/register
Content-Type: application/json
Rate Limit: 5 requests/minute per IP
```

**Request Schema:**
```typescript
interface RegisterRequest {
  email: string;           // Valid email format
  password: string;        // Min 8 chars, 1 uppercase, 1 number
  name: string;           // 2-50 characters
  inviteCode?: string;    // Optional household invite
  acceptTerms: boolean;   // Must be true
  marketingConsent?: boolean;
}
```

**Response Schema:**
```typescript
interface RegisterResponse {
  user: {
    id: string;
    email: string;
    name: string;
    householdId?: string;
    role: 'admin' | 'member';
    createdAt: string;
  };
  tokens: {
    accessToken: string;    // JWT, expires in 15min
    refreshToken: string;   // JWT, expires in 7 days
  };
  household?: {
    id: string;
    name: string;
    memberCount: number;
  };
}
```

**Error Responses:**
- `400 VALIDATION_ERROR`: Invalid input data
- `409 EMAIL_EXISTS`: Email already registered
- `404 INVALID_INVITE`: Invalid invite code
- `429 RATE_LIMIT_EXCEEDED`: Too many registration attempts

#### Autenticación de Usuario
```
POST /api/v1/auth/login
Content-Type: application/json
Rate Limit: 10 requests/minute per IP
```

**Request Schema:**
```typescript
interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;   // Extends refresh token expiry
  deviceInfo?: {
    type: 'web' | 'mobile';
    userAgent: string;
    platform: string;
  };
}
```

### 3.3 Endpoints de Gestión de Tareas

#### Crear Tarea
```
POST /api/v1/tasks
Authorization: Bearer {accessToken}
Content-Type: application/json
Rate Limit: 100 requests/hour per user
```

**Request Schema:**
```typescript
interface CreateTaskRequest {
  title: string;                    // 1-200 characters
  description?: string;             // Max 500 characters
  category: TaskCategory;           // Enum: gatos, cocina, limpieza, basura, ropa
  points: number;                   // 1-100 points
  intervalDays: number;             // 1-365 days
  room?: string;                    // Max 50 characters
  emoji?: string;                   // Single emoji
  assignmentType: AssignmentType;   // fixed, rotating, anyone
  assignedTo?: string;              // User ID for fixed assignment
  priority: Priority;               // low, medium, high, urgent
  estimatedMinutes?: number;        // 1-480 minutes
  instructions?: string;            // Max 1000 characters
  tags?: string[];                  // Max 10 tags
  isActive: boolean;
  startDate?: string;               // ISO date
  endDate?: string;                 // ISO date for temporary tasks
}

enum TaskCategory {
  GATOS = 'gatos',
  COCINA = 'cocina', 
  LIMPIEZA = 'limpieza',
  BASURA = 'basura',
  ROPA = 'ropa'
}

enum AssignmentType {
  FIXED = 'fixed',
  ROTATING = 'rotating',
  ANYONE = 'anyone'
}

enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}
```

**Response Schema:**
```typescript
interface CreateTaskResponse {
  task: {
    id: string;
    title: string;
    description?: string;
    category: TaskCategory;
    points: number;
    intervalDays: number;
    room?: string;
    emoji?: string;
    assignmentType: AssignmentType;
    assignedTo?: {
      id: string;
      name: string;
      avatar?: string;
    };
    priority: Priority;
    estimatedMinutes?: number;
    instructions?: string;
    tags: string[];
    isActive: boolean;
    nextScheduled: string;        // ISO date
    createdAt: string;
    updatedAt: string;
    householdId: string;
    createdBy: string;
  };
  nextOccurrences: string[];      // Next 5 scheduled dates
}
```

#### Completar Tarea
```
POST /api/v1/tasks/{taskId}/complete
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**Request Schema:**
```typescript
interface CompleteTaskRequest {
  completedAt?: string;           // ISO date, defaults to now
  scheduledFor: string;           // ISO date of scheduled completion
  notes?: string;                 // Max 500 characters
  actualMinutes?: number;         // Time taken to complete
  quality?: QualityRating;        // self-assessment
  photos?: string[];              // Array of photo URLs
  isRescheduled?: boolean;        // If completing late
  rescheduleReason?: string;      // Reason for rescheduling
}

enum QualityRating {
  POOR = 1,
  FAIR = 2,
  GOOD = 3,
  EXCELLENT = 4
}
```

### 3.4 Endpoints de Analytics

#### Obtener Estadísticas del Hogar
```
GET /api/v1/analytics/household/{householdId}/stats
Authorization: Bearer {accessToken}
Query Parameters: ?period=week|month|quarter&userId=optional
```

**Response Schema:**
```typescript
interface HouseholdStatsResponse {
  period: {
    start: string;
    end: string;
    type: 'week' | 'month' | 'quarter';
  };
  overview: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    totalPoints: number;
    averageCompletionTime: number;
  };
  memberStats: Array<{
    userId: string;
    name: string;
    avatar?: string;
    tasksCompleted: number;
    pointsEarned: number;
    completionRate: number;
    averageQuality: number;
    rank: number;
    streak: number;              // Current completion streak
    badges: string[];            // Earned badges
  }>;
  categoryBreakdown: Array<{
    category: TaskCategory;
    tasksCompleted: number;
    completionRate: number;
    averageTime: number;
  }>;
  trends: {
    completionRateHistory: Array<{
      date: string;
      rate: number;
    }>;
    pointsHistory: Array<{
      date: string;
      points: number;
      userId: string;
    }>;
  };
  rewards: {
    bubbleTeaCount: number;
    pizzaCount: number;
    customRewards: Array<{
      name: string;
      count: number;
      triggeredBy: string;
    }>;
  };
}
```

## 4. Arquitectura de Base de Datos

### 4.1 Diseño del Modelo de Datos

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ USERS : contains
    HOUSEHOLDS ||--o{ TASKS : has
    HOUSEHOLDS ||--o{ REWARDS : tracks
    HOUSEHOLDS ||--o{ INVITATIONS : generates
    
    USERS ||--o{ TASK_COMPLETIONS : completes
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ USER_SESSIONS : has
    
    TASKS ||--o{ TASK_COMPLETIONS : generates
    TASKS ||--o{ TASK_TEMPLATES : uses
    TASKS ||--o{ TASK_ASSIGNMENTS : has
    
    TASK_COMPLETIONS ||--o{ COMPLETION_PHOTOS : includes
    
    HOUSEHOLDS {
        ObjectId _id PK
        string name
        string inviteCode UK
        ObjectId createdBy FK
        array members
        object settings
        object subscription
        Date createdAt
        Date updatedAt
        boolean isActive
        object analytics
    }
    
    USERS {
        ObjectId _id PK
        string email UK
        string name
        string passwordHash
        string avatar
        ObjectId householdId FK
        string role
        object preferences
        object stats
        array badges
        Date lastLoginAt
        Date createdAt
        Date updatedAt
        boolean isActive
        object deviceTokens
    }
    
    TASKS {
        ObjectId _id PK
        ObjectId householdId FK
        string title
        string description
        string category
        number points
        number intervalDays
        string room
        string emoji
        ObjectId assignedTo FK
        string assignmentType
        string priority
        number estimatedMinutes
        string instructions
        array tags
        boolean isActive
        Date nextScheduled
        Date startDate
        Date endDate
        object recurrenceRule
        Date createdAt
        Date updatedAt
        ObjectId createdBy FK
    }
    
    TASK_COMPLETIONS {
        ObjectId _id PK
        ObjectId taskId FK
        ObjectId completedBy FK
        Date completedAt
        Date scheduledFor
        string notes
        number actualMinutes
        number quality
        array photos
        boolean isRescheduled
        string rescheduleReason
        number pointsEarned
        object metadata
        Date createdAt
    }
    
    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId householdId FK
        string type
        string title
        string message
        object data
        boolean isRead
        Date readAt
        Date scheduledFor
        Date createdAt
        Date expiresAt
    }
    
    REWARDS {
        ObjectId _id PK
        ObjectId householdId FK
        string rewardType
        number count
        string reason
        string triggeredBy
        object metadata
        Date createdAt
    }
```

### 4.2 Esquemas de MongoDB Optimizados

#### Esquema de Usuarios Avanzado
```javascript
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Invalid email format']
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 50
  },
  passwordHash: {
    type: String,
    required: true,
    select: false  // Never include in queries by default
  },
  avatar: {
    type: String,
    default: null,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i.test(v);
      },
      message: 'Invalid avatar URL format'
    }
  },
  householdId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    default: null,
    index: true
  },
  role: {
    type: String,
    enum: ['admin', 'member', 'guest'],
    default: 'member'
  },
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false }
    },
    timezone: { type: String, default: 'UTC' },
    language: { type: String, default: 'es' },
    theme: { type: String, enum: ['light', 'dark', 'auto'], default: 'auto' }
  },
  stats: {
    totalTasksCompleted: { type: Number, default: 0 },
    totalPointsEarned: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    averageCompletionTime: { type: Number, default: 0 },
    completionRate: { type: Number, default: 0 }
  },
  badges: [{
    name: String,
    earnedAt: Date,
    metadata: mongoose.Schema.Types.Mixed
  }],
  deviceTokens: [{
    token: String,
    platform: { type: String, enum: ['ios', 'android', 'web'] },
    lastUsed: Date
  }],
  lastLoginAt: Date,
  isActive: { type: Boolean, default: true },
  emailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String, select: false },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false }
}, {
  timestamps: true,
  toJSON: { 
    transform: function(doc, ret) {
      delete ret.passwordHash;
      delete ret.emailVerificationToken;
      delete ret.passwordResetToken;
      delete ret.passwordResetExpires;
      return ret;
    }
  }
});

// Compound indexes for performance
userSchema.index({ email: 1, isActive: 1 });
userSchema.index({ householdId: 1, role: 1 });
userSchema.index({ 'stats.totalPointsEarned': -1 });

// Pre-save middleware for password hashing
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  
  const bcrypt = require('bcryptjs');
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  const bcrypt = require('bcryptjs');
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.generateEmailVerificationToken = function() {
  const crypto = require('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = crypto.createHash('sha256').update(token).digest('hex');
  return token;
};
```

#### Esquema de Tareas Empresarial
```javascript
const taskSchema = new mongoose.Schema({
  householdId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  category: {
    type: String,
    required: true,
    enum: ['gatos', 'cocina', 'limpieza', 'basura', 'ropa'],
    index: true
  },
  points: {
    type: Number,
    required: true,
    min: 1,
    max: 100,
    default: 1
  },
  intervalDays: {
    type: Number,
    required: true,
    min: 1,
    max: 365,
    default: 7
  },
  room: {
    type: String,
    trim: true,
    maxlength: 50
  },
  emoji: {
    type: String,
    maxlength: 10,
    validate: {
      validator: function(v) {
        return !v || /^[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]$/u.test(v);
      },
      message: 'Invalid emoji format'
    }
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  assignmentType: {
    type: String,
    enum: ['fixed', 'rotating', 'anyone'],
    default: 'fixed',
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  estimatedMinutes: {
    type: Number,
    min: 1,
    max: 480
  },
  instructions: {
    type: String,
    maxlength: 1000
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 30
  }],
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  nextScheduled: {
    type: Date,
    default: Date.now,
    index: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    validate: {
      validator: function(v) {
        return !v || v > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  recurrenceRule: {
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'custom'] },
    interval: { type: Number, min: 1 },
    daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    dayOfMonth: { type: Number, min: 1, max: 31 },
    exceptions: [Date]
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastCompletedAt: Date,
  lastCompletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  completionCount: { type: Number, default: 0 },
  averageCompletionTime: { type: Number, default: 0 },
  averageQuality: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Compound indexes for performance optimization
taskSchema.index({ householdId: 1, isActive: 1, nextScheduled: 1 });
taskSchema.index({ assignedTo: 1, nextScheduled: 1 });
taskSchema.index({ category: 1, householdId: 1 });
taskSchema.index({ priority: 1, nextScheduled: 1 });
taskSchema.index({ tags: 1 });

// Virtual for overdue status
taskSchema.virtual('isOverdue').get(function() {
  return this.nextScheduled < new Date() && this.isActive;
});

// Pre-save middleware for next scheduled calculation
taskSchema.pre('save', function(next) {
  if (this.isModified('intervalDays') || this.isModified('nextScheduled')) {
    // Calculate next occurrence based on recurrence rule
    this.calculateNextScheduled();
  }
  next();
});

// Instance methods
taskSchema.methods.calculateNextScheduled = function() {
  const now = new Date();
  const current = new Date(this.nextScheduled);
  
  switch (this.recurrenceRule?.frequency || 'daily') {
    case 'daily':
      this.nextScheduled = new Date(current.getTime() + (this.intervalDays * 24 * 60 * 60 * 1000));
      break;
    case 'weekly':
      this.nextScheduled = new Date(current.getTime() + (7 * 24 * 60 * 60 * 1000));
      break;
    case 'monthly':
      const nextMonth = new Date(current);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      this.nextScheduled = nextMonth;
      break;
  }
};

taskSchema.methods.complete = async function(completedBy, completionData = {}) {
  const TaskCompletion = mongoose.model('TaskCompletion');
  
  const completion = new TaskCompletion({
    taskId: this._id,
    completedBy: completedBy,
    completedAt: completionData.completedAt || new Date(),
    scheduledFor: this.nextScheduled,
    notes: completionData.notes,
    actualMinutes: completionData.actualMinutes,
    quality: completionData.quality,
    photos: completionData.photos || [],
    isRescheduled: completionData.isRescheduled || false,
    rescheduleReason: completionData.rescheduleReason,
    pointsEarned: this.points
  });
  
  await completion.save();
  
  // Update task statistics
  this.lastCompletedAt = completion.completedAt;
  this.lastCompletedBy = completedBy;
  this.completionCount += 1;
  
  // Calculate next scheduled date
  this.calculateNextScheduled();
  
  await this.save();
  
  return completion;
};
```

### 4.3 Estrategias de Optimización de Base de Datos

#### Indexación Estratégica
```javascript
// Indexes for performance optimization
db.users.createIndex({ "email": 1, "isActive": 1 });
db.users.createIndex({ "householdId": 1, "role": 1 });
db.users.createIndex({ "stats.totalPointsEarned": -1 });

db.tasks.createIndex({ "householdId": 1, "isActive": 1, "nextScheduled": 1 });
db.tasks.createIndex({ "assignedTo": 1, "nextScheduled": 1 });
db.tasks.createIndex({ "category": 1, "householdId": 1 });

db.taskcompletions.createIndex({ "taskId": 1, "completedAt": -1 });
db.taskcompletions.createIndex({ "completedBy": 1, "completedAt": -1 });
db.taskcompletions.createIndex({ "scheduledFor": -1 });

// Compound index for analytics queries
db.taskcompletions.createIndex({ 
  "completedBy": 1, 
  "completedAt": -1, 
  "pointsEarned": 1 
});

// TTL index for notifications
db.notifications.createIndex({ "expiresAt": 1 }, { expireAfterSeconds: 0 });
```

#### Agregación Pipeline para Analytics
```javascript
// Monthly household statistics aggregation
const monthlyStatsAggregation = [
  {
    $match: {
      householdId: ObjectId(householdId),
      completedAt: {
        $gte: startOfMonth,
        $lte: endOfMonth
      }
    }
  },
  {
    $group: {
      _id: "$completedBy",
      tasksCompleted: { $sum: 1 },
      pointsEarned: { $sum: "$pointsEarned" },
      averageQuality: { $avg: "$quality" },
      totalMinutes: { $sum: "$actualMinutes" }
    }
  },
  {
    $lookup: {
      from: "users",
      localField: "_id",
      foreignField: "_id",
      as: "user"
    }
  },
  {
    $unwind: "$user"
  },
  {
    $project: {
      userId: "$_id",
      name: "$user.name",
      avatar: "$user.avatar",
      tasksCompleted: 1,
      pointsEarned: 1,
      averageQuality: { $round: ["$averageQuality", 2] },
      averageTimePerTask: { 
        $round: [{ $divide: ["$totalMinutes", "$tasksCompleted"] }, 1] 
      }
    }
  },
  {
    $sort: { pointsEarned: -1 }
  }
];
```

## 5. Seguridad y Cumplimiento

### 5.1 Arquitectura de Seguridad

```mermaid
graph TD
    subgraph "Security Layers"
        A[WAF - Web Application Firewall]
        B[DDoS Protection]
        C[Rate Limiting]
        D[API Gateway Authentication]
        E[JWT Token Validation]
        F[Role-Based Access Control]
        G[Input Validation & Sanitization]
        H[SQL Injection Prevention]
        I[XSS Protection]
        J[CSRF Protection]
    end
    
    subgraph "Data Protection"
        K[Encryption at Rest - AES-256]
        L[Encryption in Transit - TLS 1.3]
        M[Password Hashing - bcrypt]
        N[Sensitive Data Masking]
        O[Audit Logging]
    end
    
    subgraph "Compliance"
        P[GDPR Compliance]
        Q[CCPA Compliance]
        R[Data Retention Policies]
        S[Right to be Forgotten]
        T[Privacy by Design]
    end
    
    A --> B --> C --> D --> E --> F --> G --> H --> I --> J
    K --> L --> M --> N --> O
    P --> Q --> R --> S --> T
```

### 5.2 Implementación de Seguridad

#### Middleware de Seguridad
```javascript
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

// Security middleware stack
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.mynipto.com"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Rate limiting configuration
const createRateLimiter = (windowMs, max, message) => rateLimit({
  windowMs,
  max,
  message: { error: message },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({ error: message });
  }
});

// Different rate limits for different endpoints
app.use('/api/auth/login', createRateLimiter(15 * 60 * 1000, 5, 'Too many login attempts'));
app.use('/api/auth/register', createRateLimiter(60 * 60 * 1000, 3, 'Too many registration attempts'));
app.use('/api/', createRateLimiter(15 * 60 * 1000, 100, 'Too many requests'));

// Data sanitization
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(xss()); // Clean user input from malicious HTML
app.use(hpp()); // Prevent HTTP Parameter Pollution
```

#### JWT Token Management
```javascript
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

class TokenService {
  static generateTokens(payload) {
    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
      expiresIn: '15m',
      issuer: 'mynipto-api',
      audience: 'mynipto-client'
    });
    
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
      issuer: 'mynipto-api',
      audience: 'mynipto-client'
    });
    
    return { accessToken, refreshToken };
  }
  
  static verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
        issuer: 'mynipto-api',
        audience: 'mynipto-client'
      });
    } catch (error) {
      throw new Error('Invalid access token');
    }
  }
  
  static verifyRefreshToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
        issuer: 'mynipto-api',
        audience: 'mynipto-client'
      });
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }
  
  static generateSecureToken() {
    return crypto.randomBytes(32).toString('hex');
  }
}
```

### 5.3 Cumplimiento GDPR/CCPA

#### Controlador de Privacidad
```javascript
class PrivacyController {
  // Right to access personal data
  static async getPersonalData(req, res) {
    try {
      const userId = req.user.id;
      
      const userData = await User.findById(userId).select('-passwordHash');
      const taskCompletions = await TaskCompletion.find({ completedBy: userId });
      const notifications = await Notification.find({ userId });
      
      const personalData = {
        profile: userData,
        taskHistory: taskCompletions,
        notifications: notifications,
        exportedAt: new Date().toISOString()
      };
      
      res.json({
        success: true,
        data: personalData
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to export personal data' });
    }
  }
  
  // Right to be forgotten
  static async deletePersonalData(req, res) {
    try {
      const userId = req.user.id;
      
      // Anonymize user data instead of hard delete to maintain referential integrity
      await User.findByIdAndUpdate(userId, {
        email: `deleted-${userId}@deleted.com`,
        name: 'Deleted User',
        avatar: null,
        isActive: false,
        deletedAt: new Date()
      });
      
      // Remove personal information from completions
      await TaskCompletion.updateMany(
        { completedBy: userId },
        { 
          notes: '[Deleted]',
          photos: [],
          completedBy: null
        }
      );
      
      // Delete notifications
      await Notification.deleteMany({ userId });
      
      res.json({
        success: true,
        message: 'Personal data has been deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete personal data' });
    }
  }
  
  // Data portability
  static async exportPersonalData(req, res) {
    try {
      const userId = req.user.id;
      const format = req.query.format || 'json';
      
      const personalData = await this.getPersonalDataForExport(userId);
      
      if (format === 'csv') {
        const csv = this.convertToCSV(personalData);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=mynipto-data.csv');
        res.send(csv);
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=mynipto-data.json');
        res.json(personalData);
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to export personal data' });
    }
  }
}
```

## 6. Infraestructura y Despliegue

### 6.1 Arquitectura Cloud

```mermaid
graph TB
    subgraph "CDN Layer"
        A[CloudFlare CDN]
        B[Edge Locations]
    end
    
    subgraph "Load Balancer"
        C[Application Load Balancer]
        D[Health Checks]
    end
    
    subgraph "Application Tier"
        E[Web Server Instance 1]
        F[Web Server Instance 2]
        G[Web Server Instance N]
    end
    
    subgraph "Database Tier"
        H[(MongoDB Atlas - Primary)]
        I[(MongoDB Atlas - Secondary)]
        J[(Redis Cache Cluster)]
    end
    
    subgraph "Storage Tier"
        K[AWS S3 - File Storage]
        L[CloudFlare R2 - CDN Storage]
    end
    
    subgraph "Monitoring"
        M[DataDog APM]
        N[Sentry Error Tracking]
        O[CloudWatch Logs]
    end
    
    A --> B --> C --> D
    C --> E
    C --> F
    C --> G
    E --> H
    F --> H
    G --> H
    H --> I
    E --> J
    F --> J
    G --> J
    E --> K
    F --> K
    G --> K
    K --> L
    E --> M
    F --> M
    G --> M
    E --> N
    F --> N
    G --> N
    E --> O
    F --> O
    G --> O
```

### 6.2 Pipeline CI/CD

```yaml
# .github/workflows/deploy.yml
name: Deploy MyNipto

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20.11.x'
  MONGODB_URI: ${{ secrets.MONGODB_URI }}
  JWT_SECRET: ${{ secrets.JWT_SECRET }}

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:7.0
        ports:
          - 27017:27017
      redis:
        image: redis:7.0
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Install Backend Dependencies
        run: |
          cd backend
          npm ci
      
      - name: Install Frontend Dependencies
        run: |
          cd frontend
          npm ci
      
      - name: Run Backend Tests
        run: |
          cd backend
          npm run test:coverage
      
      - name: Run Frontend Tests
        run: |
          cd frontend
          npm run test:ci
      
      - name: Run E2E Tests
        run: |
          cd frontend
          npm run e2e:ci
      
      - name: Upload Coverage Reports
        uses: codecov/codecov-action@v3
        with:
          directory: ./coverage
  
  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      
      - name: Build Frontend
        run: |
          cd frontend
          npm ci
          npm run build:prod
      
      - name: Build Mobile App
        run: |
          npm run build:mobile
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
      
      - name: Deploy Backend to Railway
        run: |
          cd backend
          railway deploy --service backend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
      
      - name: Run Smoke Tests
        run: |
          npm run test:smoke
        env:
          API_URL: https://api.mynipto.com
      
      - name: Notify Deployment
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          channel: '#deployments'
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

### 6.3 Configuración de Monitoreo

#### DataDog APM Configuration
```javascript
// tracer.js
const tracer = require('dd-trace').init({
  service: 'mynipto-api',
  env: process.env.NODE_ENV,
  version: process.env.APP_VERSION,
  logInjection: true,
  analytics: true,
  runtimeMetrics: true,
  profiling: true
});

// Custom metrics
const StatsD = require('node-statsd');
const client = new StatsD({
  host: 'localhost',
  port: 8125,
  prefix: 'mynipto.'
});

class MetricsService {
  static incrementCounter(metric, tags = {}) {
    client.increment(metric, 1, tags);
  }
  
  static recordTiming(metric, duration, tags = {}) {
    client.timing(metric, duration, tags);
  }
  
  static recordGauge(metric, value, tags = {}) {
    client.gauge(metric, value, tags);
  }
  
  // Business metrics
  static recordTaskCompletion(householdId, category, points) {
    this.incrementCounter('task.completed', {
      household: householdId,
      category: category
    });
    this.recordGauge('task.points', points, {
      household: householdId,
      category: category
    });
  }
  
  static recordUserRegistration(source) {
    this.incrementCounter('user.registered', {
      source: source
    });
  }
  
  static recordAPICall(endpoint, method, statusCode, duration) {
    this.incrementCounter('api.request', {
      endpoint: endpoint,
      method: method,
      status: statusCode
    });
    this.recordTiming('api.response_time', duration, {
      endpoint: endpoint,
      method: method
    });
  }
}

module.exports = { tracer, MetricsService };
```

## 7. Estrategia de Testing

### 7.1 Pirámide de Testing

```mermaid
graph TD
    A[E2E Tests - 10%] --> B[Integration Tests - 20%]
    B --> C[Unit Tests - 70%]
    
    subgraph "E2E Tests"
        D[Cypress Tests]
        E[User Journey Tests]
        F[Cross-browser Tests]
    end
    
    subgraph "Integration Tests"
        G[API Tests]
        H[Database Tests]
        I[Service Integration]
    end
    
    subgraph "Unit Tests"
        J[Component Tests]
        K[Service Tests]
        L[Utility Tests]
    end
    
    A --> D
    A --> E
    A --> F
    B --> G
    B --> H
    B --> I
    C --> J
    C --> K
    C --> L
```

### 7.2 Configuración de Testing

#### Backend Testing con Jest
```javascript
// backend/tests/setup.js
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

// Test utilities
global.createTestUser = async (overrides = {}) => {
  const User = require('../models/User');
  const userData = {
    email: 'test@example.com',
    name: 'Test User',
    passwordHash: 'hashedpassword123',
    ...overrides
  };
  return await User.create(userData);
};

global.createTestHousehold = async (createdBy, overrides = {}) => {
  const Household = require('../models/Household');
  const householdData = {
    name: 'Test Household',
    inviteCode: 'TEST123',
    createdBy: createdBy,
    members: [{ userId: createdBy, role: 'admin' }],
    ...overrides
  };
  return await Household.create(householdData);
};
```

#### API Testing Example
```javascript
// backend/tests/api/tasks.test.js
const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');
const Household = require('../../models/Household');
const Task = require('../../models/Task');

describe('Tasks API', () => {
  let user, household, authToken;
  
  beforeEach(async () => {
    user = await createTestUser();
    household = await createTestHousehold(user._id);
    user.householdId = household._id;
    await user.save();
    
    // Generate auth token
    const TokenService = require('../../services/TokenService');
    const tokens = TokenService.generateTokens({ 
      id: user._id, 
      householdId: household._id 
    });
    authToken = tokens.accessToken;
  });
  
  describe('POST /api/v1/tasks', () => {
    it('should create a new task successfully', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        category: 'cocina',
        points: 5,
        intervalDays: 7,
        assignmentType: 'fixed',
        priority: 'medium'
      };
      
      const response = await request(app)
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(taskData)
        .expect(201);
      
      expect(response.body.success).toBe(true);
      expect(response.body.task.title).toBe(taskData.title);
      expect(response.body.task.householdId).toBe(household._id.toString());
      
      // Verify task was saved to database
      const savedTask = await Task.findById(response.body.task.id);
      expect(savedTask).toBeTruthy();
      expect(savedTask.title).toBe(taskData.title);
    });
    
    it('should validate required fields', async () => {
      const invalidTaskData = {
        description: 'Missing required fields'
      };
      
      const response = await request(app)
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidTaskData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
    
    it('should require authentication', async () => {
      const taskData = {
        title: 'Test Task',
        category: 'cocina',
        points: 5,
        intervalDays: 7
      };
      
      await request(app)
        .post('/api/v1/tasks')
        .send(taskData)
        .expect(401);
    });
  });
  
  describe('POST /api/v1/tasks/:taskId/complete', () => {
    let task;
    
    beforeEach(async () => {
      task = await Task.create({
        title: 'Test Task',
        category: 'cocina',
        points: 5,
        intervalDays: 7,
        householdId: household._id,
        assignedTo: user._id,
        createdBy: user._id,
        nextScheduled: new Date()
      });
    });
    
    it('should complete a task successfully', async () => {
      const completionData = {
        scheduledFor: task.nextScheduled.toISOString(),
        notes: 'Task completed successfully',
        actualMinutes: 30,
        quality: 4
      };
      
      const response = await request(app)
        .post(`/api/v1/tasks/${task._id}/complete`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(completionData)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.completion.pointsEarned).toBe(5);
      expect(response.body.nextScheduled).toBeTruthy();
      
      // Verify task was updated
      const updatedTask = await Task.findById(task._id);
      expect(updatedTask.lastCompletedBy.toString()).toBe(user._id.toString());
      expect(updatedTask.completionCount).toBe(1);
    });
  });
});
```

#### Frontend Testing con Angular Testing Utilities
```typescript
// frontend/src/app/services/task.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TaskService } from './task.service';
import { Task, CreateTaskRequest } from '../models/task.model';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;
  
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TaskService]
    });
    
    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });
  
  afterEach(() => {
    httpMock.verify();
  });
  
  describe('createTask', () => {
    it('should create a task successfully', () => {
      const mockTask: Task = {
        id: '1',
        title: 'Test Task',
        category: 'cocina',
        points: 5,
        intervalDays: 7,
        assignmentType: 'fixed',
        priority: 'medium',
        isActive: true,
        nextScheduled: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        householdId: 'household1',
        createdBy: 'user1'
      };
      
      const createRequest: CreateTaskRequest = {
        title: 'Test Task',
        category: 'cocina',
        points: 5,
        intervalDays: 7,
        assignmentType: 'fixed',
        priority: 'medium',
        isActive: true
      };
      
      service.createTask(createRequest).subscribe(task => {
        expect(task).toEqual(mockTask);
      });
      
      const req = httpMock.expectOne('/api/v1/tasks');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(createRequest);
      
      req.flush({ success: true, task: mockTask });
    });
    
    it('should handle creation errors', () => {
      const createRequest: CreateTaskRequest = {
        title: '',
        category: 'cocina',
        points: 5,
        intervalDays: 7,
        assignmentType: 'fixed',
        priority: 'medium',
        isActive: true
      };
      
      service.createTask(createRequest).subscribe({
        next: () => fail('Should have failed'),
        error: (error) => {
          expect(error.status).toBe(400);
          expect(error.error.error.code).toBe('VALIDATION_ERROR');
        }
      });
      
      const req = httpMock.expectOne('/api/v1/tasks');
      req.flush(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Title is required' } },
        { status: 400, statusText: 'Bad Request' }
      );
    });
  });
});
```

## 8. Métricas de Rendimiento y Escalabilidad

### 8.1 Objetivos de Rendimiento

| Métrica | Objetivo | Medición | Herramienta |
|---------|----------|----------|-------------|
| **Time to First Byte (TTFB)** | < 200ms | P95 | DataDog RUM |
| **First Contentful Paint (FCP)** | < 1.5s | P75 | Lighthouse CI |
| **Largest Contentful Paint (LCP)** | < 2.5s | P75 | Core Web Vitals |
| **Cumulative Layout Shift (CLS)** | < 0.1 | P75 | Core Web Vitals |
| **First Input Delay (FID)** | < 100ms | P75 | Core Web Vitals |
| **API Response Time** | < 500ms | P95 | DataDog APM |
| **Database Query Time** | < 100ms | P95 | MongoDB Atlas |
| **Error Rate** | < 0.1% | 24h rolling | Sentry |
| **Uptime** | 99.9% | Monthly | Pingdom |

### 8.2 Estrategias de Escalabilidad

#### Horizontal Scaling Configuration
```javascript
// Load balancer configuration
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  console.log(`Master ${process.pid} is running`);
  
  // Fork workers
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  
  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died`);
    cluster.fork(); // Restart worker
  });
} else {
  // Workers can share any TCP port
  require('./server.js');
  console.log(`Worker ${process.pid} started`);
}
```

#### Database Connection Pooling
```javascript
// Optimized MongoDB connection
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 50,        // Maximum number of connections
      minPoolSize: 5,         // Minimum number of connections
      maxIdleTimeMS: 30000,   // Close connections after 30 seconds of inactivity
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      bufferMaxEntries: 0,    // Disable mongoose buffering
      bufferCommands: false,  // Disable mongoose buffering
    });
    
    // Connection event handlers
    mongoose.connection.on('connected', () => {
      console.log('MongoDB connected successfully');
    });
    
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });
    
    return conn;
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};
```

#### Caching Strategy
```javascript
const Redis = require('redis');
const client = Redis.createClient({
  url: process.env.REDIS_URL,
  retry_strategy: (options) => {
    if (options.error && options.error.code === 'ECONNREFUSED') {
      return new Error('The server refused the connection');
    }
    if (options.total_retry_time > 1000 * 60 * 60) {
      return new Error('Retry time exhausted');
    }
    if (options.attempt > 10) {
      return undefined;
    }
    return Math.min(options.attempt * 100, 3000);
  }
});

class CacheService {
  static async get(key) {
    try {
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }
  
  static async set(key, value, ttl = 3600) {
    try {
      await client.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }
  
  static async del(key) {
    try {
      await client.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }
  
  // Cache patterns for common queries
  static getUserCacheKey(userId) {
    return `user:${userId}`;
  }
  
  static getHouseholdTasksCacheKey(householdId) {
    return `household:${householdId}:tasks`;
  }
  
  static getHouseholdStatsCacheKey(householdId, period) {
    return `household:${householdId}:stats:${period}`;
  }
}
```

## 9. Observabilidad y Monitoreo

### 9.1 Logging Strategy

```javascript
const winston = require('winston');
const { ElasticsearchTransport } = require('winston-elasticsearch');

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
      service: 'mynipto-api',
      version: process.env.APP_VERSION,
      environment: process.env.NODE_ENV
    });
  })
);

// Logger configuration
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: {
    service: 'mynipto-api',
    version: process.env.APP_VERSION
  },
  transports: [
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 5242880,
      maxFiles: 5
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add Elasticsearch transport for production
if (process.env.NODE_ENV === 'production') {
  logger.add(new ElasticsearchTransport({
    level: 'info',
    clientOpts: {
      node: process.env.ELASTICSEARCH_URL,
      auth: {
        username: process.env.ELASTICSEARCH_USERNAME,
        password: process.env.ELASTICSEARCH_PASSWORD
      }
    },
    index: 'mynipto-logs'
  }));
}

module.exports = logger;
```

### 9.2 Health Check Implementation

```javascript
// health.js
const mongoose = require('mongoose');
const Redis = require('redis');

class HealthCheckService {
  static async checkDatabase() {
    try {
      await mongoose.connection.db.admin().ping();
      return { status: 'healthy', responseTime: Date.now() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }
  
  static async checkRedis() {
    try {
      const client = Redis.createClient({ url: process.env.REDIS_URL });
      await client.ping();
      await client.quit();
      return { status: 'healthy', responseTime: Date.now() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }
  
  static async checkExternalServices() {
    const checks = {};
    
    // Check email service
    try {
      // Implement email service health check
      checks.email = { status: 'healthy' };
    } catch (error) {
      checks.email = { status: 'unhealthy', error: error.message };
    }
    
    return checks;
  }
  
  static async getSystemHealth() {
    const startTime = Date.now();
    
    const [database, redis, external] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkExternalServices()
    ]);
    
    const overallStatus = [database, redis, ...Object.values(external)]
      .every(check => check.status === 'healthy') ? 'healthy' : 'unhealthy';
    
    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      responseTime: Date.now() - startTime,
      version: process.env.APP_VERSION,
      environment: process.env.NODE_ENV,
      checks: {
        database,
        redis,
        ...external
      },
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage()
      }
    };
  }
}

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const health = await HealthCheckService.getSystemHealth();
    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});
```

## 10. Gestión de Riesgos y Mitigación

### 10.1 Matriz de Riesgos

| Riesgo | Probabilidad | Impacto | Severidad | Estrategia de Mitigación |
|--------|--------------|---------|-----------|--------------------------|
| **Falla de Base de Datos** | Media | Alto | Alto | Replica sets, backups automáticos, failover |
| **Sobrecarga de Tráfico** | Alta | Medio | Alto | Auto-scaling, CDN, rate limiting |
| **Vulnerabilidad de Seguridad** | Baja | Alto | Medio | Security audits, penetration testing |
| **Pérdida de Datos** | Baja | Alto | Medio | Backups incrementales, point-in-time recovery |
| **Dependencia de Terceros** | Media | Medio | Medio | Circuit breakers, fallback mechanisms |
| **Problemas de Rendimiento** | Media | Medio | Medio | Performance monitoring, optimization |

### 10.2 Plan de Recuperación ante Desastres

```javascript
// disaster-recovery.js
class DisasterRecoveryService {
  static async createBackup() {
    const timestamp = new Date().toISOString();
    
    try {
      // Database backup
      await this.backupDatabase(timestamp);
      
      // File storage backup
      await this.backupFileStorage(timestamp);
      
      // Configuration backup
      await this.backupConfiguration(timestamp);
      
      logger.info('Backup completed successfully', { timestamp });
      return { success: true, timestamp };
    } catch (error) {
      logger.error('Backup failed', { error: error.message, timestamp });
      throw error;
    }
  }
  
  static async restoreFromBackup(backupTimestamp) {
    try {
      // Restore database
      await this.restoreDatabase(backupTimestamp);
      
      // Restore file storage
      await this.restoreFileStorage(backupTimestamp);
      
      // Restore configuration
      await this.restoreConfiguration(backupTimestamp);
      
      logger.info('Restore completed successfully', { backupTimestamp });
      return { success: true, backupTimestamp };
    } catch (error) {
      logger.error('Restore failed', { error: error.message, backupTimestamp });
      throw error;
    }
  }
  
  static async validateBackupIntegrity(backupTimestamp) {
    // Implement backup validation logic
    const validationResults = {
      database: await this.validateDatabaseBackup(backupTimestamp),
      files: await this.validateFileBackup(backupTimestamp),
      configuration: await this.validateConfigBackup(backupTimestamp)
    };
    
    const isValid = Object.values(validationResults).every(result => result.valid);
    
    return {
      valid: isValid,
      timestamp: backupTimestamp,
      results: validationResults
    };
  }
}

// Automated backup schedule
const cron = require('node-cron');

// Daily backup at 2 AM
cron.schedule('0 2 * * *', async () => {
  try {
    await DisasterRecoveryService.createBackup();
  } catch (error) {
    logger.error('Scheduled backup failed', { error: error.message });
    // Send alert to operations team
  }
});
```

## 11. Roadmap de Desarrollo

### 11.1 Fases de Implementación

#### Fase 1: MVP Core (Semanas 1-8)
- ✅ Autenticación y gestión de usuarios
- ✅ Gestión básica de hogares
- ✅ CRUD de tareas
- ✅ Sistema de puntos básico
- ✅ Interfaz web responsive
- ✅ API REST fundamental

#### Fase 2: Funcionalidades Avanzadas (Semanas 9-16)
- 🔄 Aplicación móvil híbrida
- 🔄 Sistema de notificaciones push
- 🔄 Analytics y reportes
- 🔄 Sistema de recompensas
- 🔄 Gamificación avanzada
- 🔄 Optimizaciones de rendimiento

#### Fase 3: Escalabilidad y Optimización (Semanas 17-24)
- ⏳ Microservicios architecture
- ⏳ Advanced caching strategies
- ⏳ Real-time features (WebSocket)
- ⏳ Advanced analytics dashboard
- ⏳ Machine learning recommendations
- ⏳ Multi-language support

#### Fase 4: Enterprise Features (Semanas 25-32)
- ⏳ Advanced security features
- ⏳ Compliance certifications
- ⏳ Advanced integrations
- ⏳ White-label solutions
- ⏳ Advanced monitoring
- ⏳ Performance optimization

### 11.2 Criterios de Éxito

| Métrica | Objetivo Q1 | Objetivo Q2 | Objetivo Q3 | Objetivo Q4 |
|---------|-------------|-------------|-------------|-------------|
| **Usuarios Activos** | 1,000 | 5,000 | 15,000 | 50,000 |
| **Retención 7 días** | 60% | 70% | 75% | 80% |
| **Retención 30 días** | 30% | 40% | 50% | 60% |
| **Tiempo de Respuesta API** | <500ms | <300ms | <200ms | <150ms |
| **Uptime** | 99.5% | 99.7% | 99.9% | 99.95% |
| **NPS Score** | 30 | 50 | 60 | 70 |

## 12. Conclusiones y Próximos Pasos

### 12.1 Resumen Arquitectónico

MyNipto implementa una arquitectura moderna y escalable que combina las mejores prácticas de desarrollo web y móvil. La plataforma está diseñada para:

- **Escalabilidad**: Soportar crecimiento exponencial de usuarios
- **Rendimiento**: Ofrecer experiencia de usuario óptima
- **Seguridad**: Proteger datos sensibles con estándares enterprise
- **Mantenibilidad**: Facilitar desarrollo y operaciones continuas
- **Observabilidad**: Proporcionar visibilidad completa del sistema

### 12.2 Recomendaciones Técnicas

1. **Implementar CI/CD robusto** desde el inicio del desarrollo
2. **Establecer monitoreo proactivo** con alertas automatizadas
3. **Realizar auditorías de seguridad** regulares
4. **Optimizar rendimiento** continuamente basado en métricas reales
5. **Documentar decisiones arquitectónicas** para futuras referencias
6. **Establecer procesos de backup** y recuperación ante desastres
7. **Implementar testing automatizado** en todos los niveles

### 12.3 Consideraciones de Mantenimiento

- **Actualizaciones de dependencias** mensuales
- **Revisiones de seguridad** trimestrales
- **Optimización de base de datos** semestral
- **Auditorías de rendimiento** continuas
- **Backup testing** mensual
- **Disaster recovery drills** trimestrales

---

**Documento preparado por:** Equipo de Arquitectura MyNipto  
**Fecha:** Enero 2024  
**Versión:** 2.0  
**Próxima revisión:** Abril 2024
