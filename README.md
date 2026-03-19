# MyNipto - Household Task Tracking Application

MyNipto es una aplicación completa para el seguimiento de tareas domésticas con funcionalidades avanzadas de gestión, asignación y gamificación.

## Tecnologías Utilizadas

- **Frontend**: Angular 16 + SCSS
- **Aplicación Móvil**: Cordova
- **API**: Servicio externo en `https://soft-spawn-back-latest.onrender.com/api/mynipto`
- **Autenticación**: Supabase

## Estructura del Proyecto

```
MyNipto/
├── frontend/          # Aplicación Angular
├── mobile/            # Aplicación Cordova
├── .trae/            # Documentación técnica
└── README.md
```

## Instalación y Configuración

### Prerrequisitos

- Node.js v20.11.1 o superior
- Angular CLI
- Cordova CLI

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
 - ✅ Registro crea automáticamente un household por defecto (owner)

## Flujo de Registro y Households

- Al registrarte, la API externa asigna automáticamente un household por defecto al nuevo usuario como propietario.
- Si quieres unirte a un household existente durante el registro, puedes enviar `inviteCode` (opcional) y la API externa te añadirá como miembro en ese hogar.
- También puedes proporcionar `householdName` y `householdDescription` opcionales para personalizar el hogar por defecto.

## Desarrollo

### Scripts Disponibles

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
