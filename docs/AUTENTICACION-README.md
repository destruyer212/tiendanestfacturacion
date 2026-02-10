# 🔐 Sistema de Autenticación - Implementado

## ✅ Funcionalidades Implementadas

### Backend
- ✅ Entidad Usuario con roles (ADMIN, VENDEDOR, CAJERO, SUPERVISOR)
- ✅ Autenticación con JWT
- ✅ Encriptación de contraseñas con bcrypt
- ✅ Guards para protección de rutas
- ✅ Control de acceso por roles
- ✅ Endpoints de login y registro
- ✅ Validación de datos con class-validator

### Frontend
- ✅ Página de login profesional
- ✅ Manejo de tokens JWT
- ✅ Protección de rutas
- ✅ Información del usuario en navbar
- ✅ Logout seguro

## 📋 Usuarios de Prueba

Todos los usuarios tienen la contraseña: **123456**

| Usuario | Contraseña | Rol | Descripción |
|---------|------------|-----|-------------|
| admin | 123456 | ADMIN | Acceso completo al sistema |
| supervisor | 123456 | SUPERVISOR | Supervisión y reportes |
| vendedor1 | 123456 | VENDEDOR | Gestión de ventas |
| cajero1 | 123456 | CAJERO | Operaciones de caja |

## 🚀 Instalación

### 1. Ejecutar Script SQL

```bash
mysql -u root -p tienda_pos < database/create-usuarios.sql
```

O desde MySQL Workbench:
- Abrir `database/create-usuarios.sql`
- Ejecutar el script

### 2. Configurar Variables de Entorno

Agregar a tu archivo `.env`:

```env
JWT_SECRET=tu-secret-key-super-segura-cambiar-en-produccion
```

### 3. Reiniciar el Servidor

```bash
cd backend
npm run start:dev
```

## 📝 Endpoints API

### Autenticación (Públicos)
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar nuevo usuario
- `GET /api/auth/profile` - Obtener perfil (requiere autenticación)

### Usuarios (Protegidos)
- `GET /api/usuarios` - Listar usuarios (ADMIN, SUPERVISOR)
- `GET /api/usuarios/:id` - Obtener usuario (ADMIN, SUPERVISOR)
- `POST /api/usuarios` - Crear usuario (ADMIN)
- `PATCH /api/usuarios/:id` - Actualizar usuario (ADMIN)
- `DELETE /api/usuarios/:id` - Desactivar usuario (ADMIN)

## 🔒 Roles y Permisos

### ADMIN
- Acceso completo al sistema
- Gestión de usuarios
- Todas las funcionalidades

### SUPERVISOR
- Ver reportes
- Ver usuarios
- Supervisar operaciones
- No puede crear/editar usuarios

### VENDEDOR
- Realizar ventas
- Ver productos
- Ver inventario
- Ver clientes

### CAJERO
- Realizar ventas
- Ver productos
- Operaciones básicas

## 🎯 Uso en el Frontend

### Login
1. Ir a `http://localhost:3000/login.html`
2. Ingresar usuario y contraseña
3. O hacer click en un usuario de prueba

### Protección de Rutas
Todas las páginas (excepto login) están protegidas automáticamente. Si no hay token, redirige a login.

### Obtener Usuario Actual
```javascript
const user = authAPI.getUser();
console.log(user.nombre, user.rol);
```

### Logout
```javascript
authAPI.logout();
```

## 🔐 Seguridad

- ✅ Contraseñas encriptadas con bcrypt (10 rounds)
- ✅ Tokens JWT con expiración (8 horas)
- ✅ Validación de datos en backend
- ✅ Protección CSRF (preparado)
- ✅ Guards en todas las rutas protegidas

## 📊 Base de Datos

### Tabla: usuarios
- `id` - INT PRIMARY KEY
- `username` - VARCHAR(100) UNIQUE
- `email` - VARCHAR(255) UNIQUE
- `password` - VARCHAR(255) (encriptado)
- `nombre` - VARCHAR(100)
- `apellido` - VARCHAR(100)
- `telefono` - VARCHAR(20)
- `rol` - ENUM('ADMIN', 'VENDEDOR', 'CAJERO', 'SUPERVISOR')
- `activo` - BOOLEAN
- `createdAt` - TIMESTAMP
- `updatedAt` - TIMESTAMP

## ⚠️ Notas Importantes

1. **Cambiar JWT_SECRET en producción**: Usa una clave segura y única
2. **Contraseñas de ejemplo**: Todos los usuarios tienen "123456" - cambiar en producción
3. **Sistema local**: Por ahora funciona sin HTTPS (adecuado para desarrollo local)
4. **Tokens**: Se guardan en localStorage (considerar httpOnly cookies en producción)

## 🎉 ¡Listo!

El sistema de autenticación está completamente implementado y funcional. Puedes iniciar sesión con cualquiera de los usuarios de prueba.
