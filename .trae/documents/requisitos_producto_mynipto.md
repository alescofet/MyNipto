# MyNipto - Aplicación de Seguimiento de Tareas Domésticas

## 1. Descripción General del Producto

MyNipto es una aplicación web de gestión de tareas domésticas que permite a los usuarios organizar, automatizar y hacer seguimiento de las tareas del hogar de manera colaborativa. La aplicación incluye un sistema de puntos gamificado que fomenta la participación equitativa entre los miembros del hogar.

El producto resuelve el problema de la organización y distribución equitativa de las tareas domésticas, permitiendo a las familias y compañeros de piso mantener un hogar ordenado de manera sistemática y justa.

## 2. Características Principales

### 2.1 Roles de Usuario

| Rol | Método de Registro | Permisos Principales |
|-----|-------------------|---------------------|
| Administrador del Hogar | Registro por email y creación de hogar | Puede crear tareas, invitar usuarios, modificar configuraciones globales |
| Miembro del Hogar | Invitación por código del hogar | Puede completar tareas, ver historial, modificar sus propias asignaciones |

### 2.2 Módulos de Funcionalidad

Nuestra aplicación de seguimiento de tareas domésticas consta de las siguientes páginas principales:

1. **Página de Inicio**: dashboard principal, calendario mensual, resumen de puntos, notificaciones de tareas pendientes.
2. **Página de Calendario**: vista de calendario completa, filtros por usuario/habitación/emoji, gestión de tareas diarias.
3. **Página de Tareas**: lista completa de tareas, creación y edición de tareas, configuración de intervalos y automatización.
4. **Página de Historial**: registro de tareas completadas, estadísticas de rendimiento, filtros cronológicos.
5. **Página de Configuración**: gestión de usuarios del hogar, configuración de puntos, ajustes de notificaciones.
6. **Página de Estadísticas**: ranking de puntos, contador de recompensas (bubble tea/pizza), gráficos de progreso.

### 2.3 Detalles de Páginas

| Nombre de Página | Nombre del Módulo | Descripción de Funcionalidad |
|------------------|-------------------|------------------------------|
| Página de Inicio | Dashboard Principal | Mostrar resumen diario de tareas, próximas tareas vencidas, puntos actuales de cada usuario |
| Página de Inicio | Calendario Mensual | Vista compacta del mes actual con indicadores de tareas completadas y pendientes |
| Página de Inicio | Panel de Notificaciones | Alertas de tareas vencidas, recordatorios automáticos, notificaciones de recompensas |
| Página de Calendario | Vista de Calendario Completa | Calendario interactivo con todas las tareas, navegación por meses, vista semanal/mensual |
| Página de Calendario | Gestión de Tareas Diarias | Marcar tareas como completadas, reprogramar tareas, asignar a diferentes usuarios |
| Página de Calendario | Filtros y Agrupación | Filtrar por usuario, habitación, emoji, estado; agrupar tareas por categorías |
| Página de Tareas | Lista de Tareas | Mostrar todas las tareas con detalles, ordenar cronológicamente, buscar tareas específicas |
| Página de Tareas | Creación y Edición | Crear nuevas tareas, configurar intervalos de repetición, asignar puntos y responsables |
| Página de Tareas | Automatización | Configurar repetición automática, rotación de asignados, reglas de escalación |
| Página de Historial | Registro de Completadas | Mostrar historial completo de tareas realizadas con fechas y responsables |
| Página de Historial | Estadísticas de Rendimiento | Gráficos de productividad, tendencias de cumplimiento, análisis por usuario |
| Página de Historial | Protección de Datos | Bloquear modificaciones de semanas anteriores, mantener integridad del historial |
| Página de Configuración | Gestión de Usuarios | Invitar nuevos miembros, modificar permisos, eliminar usuarios del hogar |
| Página de Configuración | Configuración de Puntos | Definir valores de puntos por tarea, configurar umbrales de recompensas |
| Página de Configuración | Ajustes de Notificaciones | Configurar frecuencia de recordatorios, métodos de notificación |
| Página de Estadísticas | Ranking de Puntos | Mostrar puntuación actual de cada usuario, diferencias semanales |
| Página de Estadísticas | Sistema de Recompensas | Contador automático de bubble tea/pizza cuando diferencia > 30 puntos |
| Página de Estadísticas | Gráficos de Progreso | Visualización de tendencias, comparativas mensuales, objetivos cumplidos |

## 3. Proceso Principal

**Flujo del Administrador del Hogar:**
1. Registro y creación del hogar
2. Configuración inicial de tareas y puntos
3. Invitación de miembros del hogar
4. Supervisión y ajuste de configuraciones

**Flujo del Miembro del Hogar:**
1. Acceso mediante código de invitación
2. Visualización de tareas asignadas en calendario
3. Completar tareas y ganar puntos
4. Reprogramar tareas cuando sea necesario
5. Consultar historial y estadísticas

```mermaid
graph TD
    A[Página de Inicio] --> B[Página de Calendario]
    A --> C[Página de Tareas]
    A --> D[Página de Historial]
    A --> E[Página de Estadísticas]
    A --> F[Página de Configuración]
    B --> G[Gestión de Tarea Específica]
    C --> H[Crear/Editar Tarea]
    G --> B
    H --> C
    D --> I[Detalle de Historial]
    I --> D
    E --> J[Detalle de Estadísticas]
    J --> E
    F --> K[Configuración Específica]
    K --> F
```

## 4. Diseño de Interfaz de Usuario

### 4.1 Estilo de Diseño

- **Colores primarios**: Azul principal (#3B82F6), Verde para completadas (#10B981)
- **Colores secundarios**: Gris claro (#F3F4F6), Naranja para pendientes (#F59E0B)
- **Estilo de botones**: Redondeados con sombras suaves, efectos hover
- **Fuente**: Inter o similar, tamaños 14px (texto), 18px (títulos), 24px (encabezados)
- **Estilo de layout**: Diseño de tarjetas con espaciado generoso, navegación lateral fija
- **Iconos y emojis**: Iconos de Lucide React, emojis nativos para categorización de tareas

### 4.2 Resumen de Diseño de Páginas

| Nombre de Página | Nombre del Módulo | Elementos de UI |
|------------------|-------------------|----------------|
| Página de Inicio | Dashboard Principal | Tarjetas de resumen con gradientes, gráficos circulares de progreso, lista de tareas con checkboxes |
| Página de Calendario | Vista de Calendario | Calendario estilo grid, colores por estado de tarea, modal para detalles, botones de navegación |
| Página de Tareas | Lista de Tareas | Tabla responsive con filtros, botones de acción, modal de creación con formulario multi-paso |
| Página de Historial | Registro Histórico | Timeline vertical, tarjetas de historial con avatares, filtros de fecha con date picker |
| Página de Estadísticas | Gráficos de Rendimiento | Gráficos de barras y líneas, medidores de progreso, tarjetas de métricas con iconos |
| Página de Configuración | Panel de Configuración | Formularios organizados en secciones, toggles para configuraciones, botones de acción destacados |

### 4.3 Responsividad

La aplicación está diseñada con enfoque mobile-first, adaptándose completamente a dispositivos móviles y tablets. Incluye optimización para interacciones táctiles, navegación por gestos y layouts que se reorganizan según el tamaño de pantalla.