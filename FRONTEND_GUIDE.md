# Documentación Técnica Frontend - MyNipto

Este documento describe la implementación completa del frontend para MyNipto, con rutas, integración con API, arquitectura de componentes, flujos de usuario, configuración de entorno, testing, seguridad y performance.

## 1. Documentación de rutas frontend

### 1.1 Rutas públicas

| Ruta | Parámetros | Método | Descripción | Acceso |
|------|------------|--------|-------------|--------|
| `/` | - | GET | Landing y presentación del producto | Público |
| `/login` | - | GET | Acceso con proveedor OAuth | Público |
| `/callback` | `code` | GET | Callback OAuth | Público |

### 1.2 Rutas autenticadas

| Ruta | Parámetros | Método | Descripción | Acceso |
|------|------------|--------|-------------|--------|
| `/app` | - | GET | Dashboard principal | Autenticado |
| `/app/households` | - | GET | Selector de hogares | Autenticado |
| `/app/households/:id` | `id` | GET | Detalle del hogar | Autenticado |
| `/app/tasks` | `householdId` | GET | Lista de tareas | Autenticado |
| `/app/tasks/:id` | `id` | GET | Detalle de tarea | Autenticado |
| `/app/history` | `householdId` | GET | Historial de completados | Autenticado |
| `/app/profile` | - | GET | Perfil de usuario | Autenticado |

### 1.3 Rutas de administración

| Ruta | Parámetros | Método | Descripción | Acceso |
|------|------------|--------|-------------|--------|
| `/app/households/:id/settings` | `id` | GET | Configuración de hogar | Admin |
| `/app/households/:id/invite` | `id` | GET | Generar invitaciones | Admin |
| `/app/tasks/new` | `householdId` | GET | Crear nueva tarea | Admin |
| `/app/tasks/:id/edit` | `id` | GET | Editar tarea | Admin |

### 1.4 Ejemplo de configuración de rutas

```javascript
const routes = [
  { path: '/', layout: 'public', page: 'Landing' },
  { path: '/login', layout: 'public', page: 'Login' },
  { path: '/callback', layout: 'public', page: 'AuthCallback' },
  { path: '/app', layout: 'protected', page: 'Dashboard' },
  { path: '/app/households', layout: 'protected', page: 'Households' },
  { path: '/app/households/:id', layout: 'protected', page: 'HouseholdDetail' },
  { path: '/app/households/:id/settings', layout: 'admin', page: 'HouseholdSettings' },
  { path: '/app/tasks', layout: 'protected', page: 'TaskList' },
  { path: '/app/tasks/new', layout: 'admin', page: 'TaskCreate' },
  { path: '/app/tasks/:id', layout: 'protected', page: 'TaskDetail' },
  { path: '/app/tasks/:id/edit', layout: 'admin', page: 'TaskEdit' }
];
```

### 1.5 Restricciones de acceso

- Público: sin sesión.
- Autenticado: sesión válida y token Supabase activo.
- Admin: rol `admin` dentro del hogar seleccionado.

## 2. Guía de integración API

### 2.1 Base URL

- Producción: `https://soft-spawn-back-latest.onrender.com/api/mynipto`
- Desarrollo: `http://localhost:5000/api/mynipto`

### 2.2 Headers requeridos

- `Authorization: Bearer <SUPABASE_ACCESS_TOKEN>`
- `Content-Type: application/json`

### 2.3 Cliente HTTP reutilizable

```javascript
export const apiFetch = async (path, options = {}, token) => {
  const res = await fetch(`${process.env.VITE_API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    throw { status: res.status, payload };
  }
  return payload;
};
```

### 2.4 Endpoints de hogares

**GET** `/households`

Respuesta 200:
```json
[
  {
    "_id": "65f0...",
    "name": "Casa Centro",
    "description": "Piso compartido",
    "adminId": "supabase-user-id",
    "members": [
      { "userId": "supabase-user-id", "role": "admin", "points": 12, "joinedAt": "2026-02-07T10:00:00.000Z" }
    ]
  }
]
```

**POST** `/households`

Request:
```json
{
  "name": "Casa Centro",
  "description": "Piso compartido"
}
```

Respuesta 201:
```json
{
  "_id": "65f0...",
  "name": "Casa Centro",
  "description": "Piso compartido",
  "adminId": "supabase-user-id",
  "members": [
    { "userId": "supabase-user-id", "role": "admin", "points": 0, "joinedAt": "2026-02-07T10:00:00.000Z" }
  ]
}
```

**GET** `/households/:id`

Respuesta 200:
```json
{
  "_id": "65f0...",
  "name": "Casa Centro",
  "members": [
    { "userId": "a1", "role": "admin", "points": 15, "name": "Ana", "email": "ana@mail.com", "picture": "https://..." },
    { "userId": "b2", "role": "member", "points": 5, "name": "Luis", "email": "luis@mail.com", "picture": "https://..." }
  ]
}
```

**PUT** `/households/:id`

Request:
```json
{
  "name": "Casa Centro Renovada",
  "description": "Nuevo nombre"
}
```

**POST** `/households/:id/invite`

Request:
```json
{
  "expiresInHours": 24
}
```

Respuesta 201:
```json
{
  "code": "X9Y8Z7W6",
  "expiresAt": "2026-02-08T10:00:00.000Z"
}
```

**POST** `/households/join`

Request:
```json
{
  "code": "X9Y8Z7W6"
}
```

Respuesta 200:
```json
{
  "success": true,
  "message": "Joined household successfully",
  "householdId": "65f0..."
}
```

**GET** `/households/:id/stats`

Respuesta 200:
```json
{
  "householdId": "65f0...",
  "totalTasks": 14,
  "completedTasks": 9,
  "pendingTasks": 5,
  "completionRate": 0.64,
  "pointsByUser": [
    { "userId": "a1", "role": "admin", "points": 15 },
    { "userId": "b2", "role": "member", "points": 5 }
  ]
}
```

### 2.5 Endpoints de tareas

**GET** `/tasks?householdId=...&status=...&assignedTo=...`

Respuesta 200:
```json
[
  {
    "_id": "701a...",
    "householdId": "65f0...",
    "title": "Limpiar cocina",
    "description": "Encimera y suelo",
    "createdBy": "a1",
    "assignedTo": "b2",
    "status": "pending",
    "dueDate": "2026-02-08T10:00:00.000Z",
    "points": 3,
    "priority": "high",
    "tags": ["cocina"]
  }
]
```

**POST** `/tasks`

Request:
```json
{
  "householdId": "65f0...",
  "title": "Limpiar cocina",
  "description": "Encimera y suelo",
  "assignedTo": "b2",
  "dueDate": "2026-02-08T10:00:00.000Z",
  "points": 3,
  "priority": "high",
  "tags": ["cocina"]
}
```

**GET** `/tasks/:id`

Respuesta 200:
```json
{
  "_id": "701a...",
  "householdId": "65f0...",
  "title": "Limpiar cocina",
  "status": "pending"
}
```

**PUT** `/tasks/:id`

Request:
```json
{
  "title": "Limpiar cocina y baño",
  "assignedTo": "a1",
  "priority": "medium"
}
```

**POST** `/tasks/:id/complete`

Request:
```json
{
  "completed": true
}
```

### 2.6 Manejo de errores

Errores esperados:

- `400` validación de parámetros
- `401` token inválido o ausente
- `403` sin permisos
- `404` recurso inexistente
- `429` rate limit de invitaciones
- `500` error del servidor

Ejemplo de manejo:

```javascript
try {
  const data = await apiFetch('/tasks', { method: 'GET' }, token);
  return data;
} catch (err) {
  if (err.status === 401) return { ui: 'session-expired' };
  if (err.status === 403) return { ui: 'forbidden' };
  return { ui: 'generic-error' };
}
```

## 3. Arquitectura de componentes

### 3.1 Estructura de carpetas sugerida

```
src/
  app/
    routes/
    layouts/
    guards/
  features/
    auth/
    households/
    tasks/
    dashboard/
    history/
  shared/
    ui/
    hooks/
    services/
    utils/
  store/
  assets/
```

### 3.2 Naming conventions

- Componentes: `PascalCase`
- Hooks: `useCamelCase`
- Servicios API: `camelCase`
- Rutas: kebab-case

### 3.3 Principios de componentización

- Presentacionales en `shared/ui`
- Lógica de dominio en `features/*`
- Composición desde `app/routes`
- Formularios con estado local y validaciones explícitas

### 3.4 Estado global y local

Global:

- sesión Supabase
- hogar activo
- permisos del usuario en el hogar
- tareas en cache por hogar

Local:

- formularios
- filtros de lista
- estado de carga por pantalla

### 3.5 Comunicación padre-hijo

- Props para datos y callbacks
- Eventos controlados desde el padre
- Estado derivado calculado en el contenedor

## 4. Flujos de usuario completos

### 4.1 Login

```mermaid
flowchart TD
  A[Visita /login] --> B[Click en proveedor OAuth]
  B --> C[Redirección a Supabase]
  C --> D[Callback /callback]
  D --> E[Guardar sesión]
  E --> F[Redirigir a /app]
```

Validaciones:

- sesión válida antes de entrar a rutas protegidas
- refresh de sesión si expiró

### 4.2 Registro

El registro es equivalente al flujo de login con OAuth. La API externa crea el usuario al primer acceso.

### 4.3 Dashboard

```mermaid
flowchart TD
  A[/app] --> B[Cargar hogares]
  B --> C{Tiene hogares}
  C -->|No| D[Mostrar crear/unirse]
  C -->|Sí| E[Seleccionar hogar]
  E --> F[Guardar hogar activo]
  F --> G[Ver métricas y tareas]
```

### 4.4 CRUD de hogares

```mermaid
flowchart TD
  A[Crear hogar] --> B[POST /households]
  B --> C[Actualizar listado]
  D[Editar hogar] --> E[PUT /households/:id]
  E --> C
  F[Generar invite] --> G[POST /households/:id/invite]
  G --> H[Mostrar código]
  I[Unirse con código] --> J[POST /households/join]
  J --> C
```

Validaciones:

- nombre requerido en creación
- permisos admin para edición e invitaciones
- control de expiración de código

### 4.5 CRUD de tareas

```mermaid
flowchart TD
  A[Crear tarea] --> B[POST /tasks]
  B --> C[Refrescar lista]
  D[Editar tarea] --> E[PUT /tasks/:id]
  E --> C
  F[Completar tarea] --> G[POST /tasks/:id/complete]
  G --> C
```

Validaciones:

- `householdId` y `title` obligatorios
- asignado debe pertenecer al hogar
- edición solo admin o asignado

## 5. Configuración del entorno

### 5.1 Variables de entorno

Requeridas:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `API_BASE_URL`

Ejemplo:

```env
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu-anon-key
API_BASE_URL=https://soft-spawn-back-latest.onrender.com/api/mynipto
```

### 5.2 Dependencias

- Cliente Supabase
- Cliente HTTP nativo o librería de fetch

### 5.3 Scripts de build y deploy

Define scripts de acuerdo al framework elegido. Mínimo:

- `dev`
- `build`
- `preview`

### 5.4 CORS y autenticación

- La API externa acepta CORS global con `cors()`
- Todas las rutas MyNipto requieren `Authorization: Bearer`

## 6. Testing y validaciones

### 6.1 Casos de prueba por ruta

| Ruta | Caso | Resultado esperado |
|------|------|--------------------|
| `/login` | OAuth exitoso | Redirige a `/app` |
| `/app/households` | Sin sesión | Redirige a `/login` |
| `/app/households/:id/settings` | Usuario no admin | Muestra 403 |
| `/app/tasks` | householdId inválido | Muestra error de validación |
| `/app/tasks/:id` | tarea inexistente | Muestra 404 |

### 6.2 Validaciones de formularios

- Crear hogar: nombre obligatorio
- Crear tarea: título obligatorio
- Invitar: expiración positiva
- Unirse: código de 8 caracteres

### 6.3 Manejo de errores en UI

- `401`: modal de sesión expirada y logout
- `403`: pantalla de acceso denegado
- `404`: estado vacío con acción de retorno
- `429`: reintento con cooldown

### 6.4 Pruebas de integración

- Login -> crear hogar -> crear tarea -> completar tarea
- Admin genera código -> miembro se une -> miembro completa tarea

## 7. Seguridad frontend

### 7.1 Tokens

- Mantener token en memoria o almacenamiento seguro
- Refrescar sesión con Supabase antes de llamadas críticas
- Invalidar token en logout

### 7.2 XSS y sanitización

- Escapar contenido al renderizar textos
- Validar inputs en cliente antes de enviar
- No interpolar HTML sin sanitización

### 7.3 Permisos

- Guard de rutas admin basado en rol del hogar
- Guard de tareas basado en asignación o rol admin

## 8. Performance y optimización

### 8.1 Estrategias

- Lazy loading de rutas
- Code splitting por feature
- Cache de respuestas por hogar
- Memoización de listas grandes

### 8.2 Assets

- Imágenes responsivas
- Carga diferida de avatares
- Compresión en build

### 8.3 Métricas recomendadas

- Time to Interactive
- First Contentful Paint
- Largest Contentful Paint
- Error rate por pantalla

## 9. Snippets reutilizables y templates

### 9.1 Guard de rutas

```javascript
export const requireAuth = (session, navigate) => {
  if (!session) {
    navigate('/login');
    return false;
  }
  return true;
};
```

### 9.2 Guard de admin

```javascript
export const requireAdmin = (household, userId) => {
  if (!household) return false;
  if (household.adminId === userId) return true;
  return household.members.some(m => m.userId === userId && m.role === 'admin');
};
```

### 9.3 Template de página

```javascript
export const Page = ({ title, children }) => {
  return (
    <section>
      <h1>{title}</h1>
      <div>{children}</div>
    </section>
  );
};
```

### 9.4 Template de llamada API

```javascript
export const listTasks = (token, householdId) => {
  return apiFetch(`/tasks?householdId=${householdId}`, { method: 'GET' }, token);
};
```
