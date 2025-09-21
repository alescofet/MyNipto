# MyNipto - Household Task Tracking Application

MyNipto es una aplicación completa para el seguimiento de tareas domésticas con funcionalidades avanzadas de gestión, asignación y gamificación.

## Tecnologías Utilizadas

- **Frontend**: Angular 16 + SCSS
- **Backend**: Node.js + Express.js + TypeScript
- **Base de Datos**: MongoDB
- **Aplicación Móvil**: Cordova
- **Autenticación**: JWT

## Estructura del Proyecto

```
MyNipto/
├── frontend/          # Aplicación Angular
├── backend/           # API REST con Express.js
├── mobile/            # Aplicación Cordova
├── .trae/            # Documentación técnica
└── README.md
```

## Instalación y Configuración

### Prerrequisitos

- Node.js v20.11.1 o superior
- MongoDB
- Angular CLI
- Cordova CLI

### Backend

1. Navegar al directorio backend:
   ```bash
   cd backend
   ```

2. Instalar dependencias:
   ```bash
   npm install
   ```

3. Configurar variables de entorno:
   ```bash
   cp .env.example .env
   # Editar .env con tus configuraciones
   ```

4. Ejecutar en modo desarrollo:
   ```bash
   npm run dev
   ```

### Frontend

1. Navegar al directorio frontend:
   ```bash
   cd frontend
   ```

2. Instalar dependencias:
   ```bash
   npm install
   ```

3. Ejecutar en modo desarrollo:
   ```bash
   ng serve
   ```

### Aplicación Móvil

1. Navegar al directorio mobile:
   ```bash
   cd mobile
   ```

2. Agregar plataformas:
   ```bash
   cordova platform add android
   cordova platform add ios
   ```

3. Compilar y ejecutar:
   ```bash
   cordova run android
   ```

## Funcionalidades Principales

- ✅ Calendario de tareas domésticas
- ✅ Automatización por intervalos
- ✅ Asignación de tareas a personas específicas o rotación
- ✅ Historial de completado de tareas
- ✅ Filtrado y ordenamiento avanzado
- ✅ Agrupación por emoji/habitación
- ✅ Sistema de puntos
- ✅ Semanas pasadas bloqueadas con historial
- ✅ Contador automático de bubble tea/pizza
- ✅ Soporte multi-usuario

## Desarrollo

### Scripts Disponibles

#### Backend
- `npm run dev` - Ejecutar en modo desarrollo con nodemon
- `npm run build` - Compilar TypeScript
- `npm start` - Ejecutar versión compilada

#### Frontend
- `ng serve` - Servidor de desarrollo
- `ng build` - Compilar para producción
- `ng test` - Ejecutar tests

## Contribución

1. Fork el proyecto
2. Crear una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## Licencia

Este proyecto está bajo la Licencia ISC.